# 3D product video maker

Makes vertical 3D product videos (1080x1920) on your own computer. It never contacts Claude and uses no credits.

## Set it up (once)

1. Install **Python 3.10 to 3.13** from python.org. On Windows, tick **"Add python.exe to PATH"** in the installer.
2. Double-click **setup-windows.bat**. On a Mac or Linux, open Terminal in this folder and run `bash setup-mac-linux.sh`.

You need about 2 GB of free space and the internet for this step, and for the first video (it downloads a free speech model). After that it works offline.

## Make a video

Open a terminal in this folder. On Windows: open the folder, click the address bar, type `cmd`, press Enter.
**On a Mac or Linux, type `./video` wherever it says `video` below.**

| Step | What to do |
|---|---|
| 1 | `video new air-fryer` makes the folder `projects/air-fryer` |
| 2 | Put the product photo in that folder as `product.png` (plain white background) |
| 3 | Edit `script.txt` in that folder |
| 4 | `video voice air-fryer` prints the text to paste into ElevenLabs. Save the recording in the folder as `voice.mp3` |
| 5 | `video preview air-fryer` makes a quick small version |
| 6 | `video make air-fryer` makes `captioned.mp4` and `clean.mp4` in the `finished` folder |

If it stops halfway, run the same command again and it carries on.

## The script file

One line per scene. The scene and any on-screen words go in the first brackets. What the voice says comes after.

    product: product.png
    height: 0.35

    [phone | £4.80 | for chips | Third time this week]  [deadpan] You've bought chips again.
    [fridge]  There's food in. You just looked at it.
    [product]  So, try this one.
    [fact | 20 min | start to finish]  Chips in twenty minutes.
    [show]  Your takeaway is going to ring to check you're all right.

- `height` is the real height in metres. Small things go on the coffee table, bigger things on the floor.
- Brackets later in a line, such as `[sighs]`, are ElevenLabs directions. They are never shown on screen.
- Type `video scenes` to see all the scenes.
- To spell a word differently in the captions: `caption: You-may = UMAY`
- For a proper 3D product, use a `.glb` file: `product: product.glb`. If it faces the wrong way, add `turn: 90`.

## What it can't do

- It can't write scripts or invent new scenes. It uses the 21 in the list, with your words on them.
- A photo is flat. It looks fine from the front, but it can't show the back, open, or show the inside. A `.glb` can turn, but not open or move.
- `walk` and `fold` only work with the built-in UMAY treadmill. Other products get the `show` scene instead.
- English voiceovers only.

ElevenLabs is separate and has its own limits. Any recording works, including your own voice on your phone (mp3, wav or m4a).

## If something goes wrong

- **It's slow or the computer struggles:** add `--workers 1`, such as `video make air-fryer --workers 1`.
- **The picture is black or the 3D scene doesn't load:** use software drawing, which is slower. Windows: type `set SOFTWARE_3D=1` first. Mac or Linux: type `export SOFTWARE_3D=1` first.
- **"only x% of the script matches":** `voice.mp3` is not the recording of that `script.txt`.

Credits: see CREDITS.txt.
