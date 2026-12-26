# Change the 3D art

The people, animals, food and toys (`public/models/`) and the places behind
the games (`public/worlds/`) are made by small Python scripts in
`tools/blender/`. You only need [Blender](https://www.blender.org) 5 if you want
to change them. Work in a folder called `.art/` (git ignores it) and give
Blender full paths:

    blender -b -P tools/blender/people.py  -- kina   <full path>/.art/kina.glb
    blender -b -P tools/blender/animals.py -- kucing <full path>/.art/kucing.glb
    blender -b -P tools/blender/food.py    --        <full path>/.art/food.glb
    blender -b -P tools/blender/props.py   --        <full path>/.art/garden.glb garden   # or: toys
    blender -b -P tools/blender/fun.py     --        <full path>/.art/fun.glb fun
    blender -b -P tools/blender/places.py  -- meadow <full path>/.art/world-meadow.png 1920 64

Then shrink the results for the web:

    npm run pack:models   # .art/*.glb -> art/models (full detail) -> public/models (small)
    npm run pack:worlds   # .art/world-*.png -> public/worlds
    npm run pictures      # the menu pictures, with `npm run dev` open
    npm run screenshots   # the pictures in the README, also with `npm run dev` open
