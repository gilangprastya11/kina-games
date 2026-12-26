// Crops a photograph to the toy and lets it fill its picture.
const PICTURE = 360; // pixels, sharp on a phone and on a tablet

const makeCanvas = (size) => Object.assign(document.createElement('canvas'), { width: size, height: size });

/** WebGL pixels come upside down, and darker where they are see-through. */
export function cutOut(pixels, size) {
  const sheet = makeCanvas(size);
  const image = new ImageData(size, size);
  let [left, right, top, bottom] = [size, 0, size, 0];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const from = ((size - 1 - y) * size + x) * 4;
      const to = (y * size + x) * 4;
      const a = pixels[from + 3];
      image.data[to + 3] = a;
      if (a < 8) continue;
      for (let k = 0; k < 3; k++) image.data[to + k] = Math.min(255, (pixels[from + k] * 255) / a);
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  sheet.getContext('2d').putImageData(image, 0, 0);

  const [w, h] = [right - left, bottom - top];
  const k = Math.min(PICTURE / w, PICTURE / h);
  const picture = makeCanvas(PICTURE);
  const c = picture.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(sheet, left, top, w, h, (PICTURE - w * k) / 2, PICTURE - h * k, w * k, h * k);
  return picture;
}
