# Doodle Duel: Human vs AI

Can humans and AI understand each other's drawings? Doodle Duel is a browser game that runs two pre-trained neural networks locally, with no remote API calls.

Pair project for CSC1147 Foundations of Artificial Intelligence, Dublin City University, 2026. I designed the game and wrote the code.

**[Play it on Ancient Brain](https://ancientbrain.com/world.php?world=6589279220)** (press Run World)

![The AI drew a bicycle and DoodleNet guessed it with 88% confidence](images/ai-draws.png)

## Three modes
- **You Draw:** you get a word and 20 seconds. The AI tries to guess your drawing.
- **AI Draws:** the AI draws, and you race another AI to name it.
- **AI vs AI Test:** one AI draws 18 words, three times each, and the other guesses.

## How it works
| Model | Type | Job |
|---|---|---|
| DoodleNet | Convolutional neural network | Recognises a 28 × 28 drawing from 345 categories |
| SketchRNN | Recurrent neural network | Draws, one pen stroke at a time |

Both models were trained by others on Google's Quick, Draw! dataset. This project runs them in the browser and tests how well they work together.

## Results
Over six test runs, DoodleNet recognised **79%** of SketchRNN's drawings (255 of 324). Single runs ranged from 69% to 85%.

The 18 words were chosen partly because they work well, so 79% describes this game and not DoodleNet in general.

![Result of one test run, with a score out of 3 for each word](images/ai-vs-ai-test.png)

## What I learned
- **Input matters as much as the model.** Early guesses were nearly all wrong because thin lines vanished when the drawing was shrunk. Cropping the drawing and redrawing it with a thinner line got 14 of 14 simple test doodles right.
- **Memory needs managing.** Loading a new model every round caused a GPU memory warning. Each model now loads once and is reused.

## Files
| File | What it is |
|---|---|
| `doodle-duel.js` | All the code for the game and the test |
| `images/` | Screenshots |

## Running it
Use the Play link above. The first load takes a moment while the models download, and the AI vs AI Test downloads about 150 MB the first time.

The code was written for the [Ancient Brain](https://ancientbrain.com/) platform and its ML5 template, so `doodle-duel.js` won't run on its own outside that platform without changes.

## Credits
- [DoodleNet](https://github.com/yining1023/doodleNet) by Yining Shi
- [SketchRNN](https://arxiv.org/abs/1704.03477) by David Ha and Douglas Eck
- [Quick, Draw! dataset](https://quickdraw.withgoogle.com/data) by Google
- [ml5.js](https://ml5js.org/), [p5.js](https://p5js.org/) and [TensorFlow.js](https://www.tensorflow.org/js)
- ML5 template by [Ancient Brain](https://ancientbrain.com/)
