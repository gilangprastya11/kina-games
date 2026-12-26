"""Loads VoxCPM2 on an ordinary computer (6 GB graphics card, little free memory).

The usual way first builds the whole model in main memory (9 GB) and then needs
4.6 GB on the graphics card. Here the parts go to the card one by one, and the
two language models are kept in 8 bits (about 2.6 GB in total).
"""
import json
from contextlib import contextmanager
from pathlib import Path

import torch
import torch.nn as nn
import torch.nn.functional as F
from safetensors import safe_open
from transformers import LlamaTokenizerFast
from voxcpm.model.voxcpm2 import AudioVAEV2, VoxCPM2Model, VoxCPMConfig

GROUP = 128  # so many weights share one scale; small groups keep it exact
LONGEST = 1024  # steps of sound and text together; one step is about 0.16 s


@contextmanager
def without_weights():
    """New layers take no memory until they get their real weights."""
    original = nn.Module.register_parameter

    def register(module, name, param):
        original(module, name, param)
        if param is not None:
            module._parameters[name] = nn.Parameter(param.to('meta'), requires_grad=False)

    nn.Module.register_parameter = register
    try:
        yield
    finally:
        nn.Module.register_parameter = original


class Linear8bit(nn.Module):
    def __init__(self, weight, bias):
        super().__init__()
        self.shape = weight.shape
        groups = weight.float().reshape(weight.shape[0], -1, GROUP)
        scale = groups.abs().amax(-1, keepdim=True).clamp(min=1e-8) / 127
        self.register_buffer('small', (groups / scale).round().to(torch.int8))
        self.register_buffer('scale', scale.to(torch.bfloat16))
        self.register_buffer('bias', bias)

    def forward(self, x):
        weight = (self.small.to(torch.bfloat16) * self.scale).reshape(self.shape)
        return F.linear(x, weight, self.bias)


def make_small(parent, name, layer):
    if layer.weight.shape[1] % GROUP == 0:
        setattr(parent, name, Linear8bit(layer.weight.data, None if layer.bias is None else layer.bias.data))


def fill(model, weights_file):
    """Gives every layer its weights; the big language models become 8 bit on the way."""
    with safe_open(weights_file, framework='pt', device='cpu') as weights:
        waiting = {}
        for key in weights.keys():
            waiting.setdefault(key.rpartition('.')[0], []).append(key)
        for path, keys in waiting.items():
            layer = model.get_submodule(path)
            for key in keys:
                name = key.rpartition('.')[2]
                value = nn.Parameter(weights.get_tensor(key).to(model.device), requires_grad=False)
                layer._parameters[name] = value
            if isinstance(layer, nn.Linear) and path.startswith(('base_lm.', 'residual_lm.')):
                parent, _, name = path.rpartition('.')
                make_small(model.get_submodule(parent), name, layer)


def load(folder):
    folder = Path(folder)
    config = VoxCPMConfig.model_validate(json.loads((folder / 'config.json').read_text(encoding='utf8')))
    config.max_length = LONGEST
    sound = AudioVAEV2(config=config.audio_vae_config)
    saved = torch.load(folder / 'audiovae.pth', map_location='cpu', weights_only=True, mmap=True)
    sound.load_state_dict(saved.get('state_dict', saved), strict=False)
    with without_weights():
        model = VoxCPM2Model(config, LlamaTokenizerFast.from_pretrained(folder), sound, device='cuda')
    model.audio_vae = model.audio_vae.to('cuda', torch.float32)
    fill(model, folder / 'model.safetensors')
    empty = [name for name, p in model.named_parameters() if p.is_meta]
    if empty:
        raise RuntimeError(f'No weights for {empty[:5]}')
    for part in model.children():
        if part is not model.audio_vae:
            for module in part.modules():
                module._buffers.update({k: b if b is None else b.to('cuda') for k, b in module._buffers.items()})
    torch.cuda.empty_cache()
    return model.eval()


def remember(model, clip, words=None):
    """The voice of a clip. With the words in it, new lines carry on in its melody too."""
    return model.build_prompt_cache(prompt_text=words, prompt_wav_path=clip if words else None, reference_wav_path=clip)


def speak(model, text, voice, seed=0, steps=10, strength=2.0):
    """One take of a line, as 48 kHz sound."""
    torch.manual_seed(seed)
    takes = model._generate_with_prompt_cache(
        target_text=text, prompt_cache=voice, inference_timesteps=steps, cfg_value=strength, max_len=100
    )
    wav, *_ = next(takes)
    return wav.squeeze(0).float().cpu().numpy()
