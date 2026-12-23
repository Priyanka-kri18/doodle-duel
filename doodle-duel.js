// Doodle Duel: Human vs AI
// by Priyanka Kumari
//
// ML5 drawing game using DoodleNet and SketchRNN
// Uses Ancient Brain ML5 template
// You draw with the mouse - AI guesses; AI draws - you guess
// Models download and run locally in the browser
// DoodleNet: A model that guesses drawings
// SketchRNN: A model that draws a picture
//
// Credits:
// Ancient Brain: https://ancientbrain.com/
// ml5.js library: https://ml5js.org/
// p5.js library: https://p5js.org/reference/
// TensorFlow.js: https://www.tensorflow.org/js
// DoodleNet model: https://github.com/yining1023/doodleNet
// DoodleNet name list: https://github.com/ml5js/ml5-library
// SketchRNN model (Google Magenta): https://magenta.tensorflow.org/sketch-rnn-demo
// Quick, Draw! dataset: https://quickdraw.withgoogle.com/data
// W3Schools JavaScript: https://www.w3schools.com/js/

// hide the run, pause and step buttons
AB.drawRunControls = false;

// --------- Variables Declaration ---------
let doodleNet;					// the DoodleNet AI model
let classNames = [];            // the 345 things DoodleNet knows
let modelReady = false;			// true once the model has loaded sucessfully
let pad;						// the white drawing pad
let smallPad;                   // a tiny 28 x 28 copy of drawing
let lines = [];                 // every short line drawn, saved as [x1, y1, x2, y2]

let sketchRNN;                  // the sketchRNN model
let sketchModels = {};          // models already loaded
let aiX, aiY;                   // AI's pen position on the pad
let aiPen = "down";             // the AI's pen
let aiDrawing = false;          // true while the AI is busy
let aiCategory = "";            // thing that AI draws

let targetWord = "";            // word the player has to draw
let roundActive = false;        // true while a "You Draw" round is running
let roundStart = 0;             // when the round started (in milliseconds)
let aiScore = 0;                // score for DoodleNet
let yourScore = 0;              // player's score
let yourGuess = "";             // player's guess for the AI's drawing
let guessBox;                   // box to enter the guess
let messageText = "";           // message under the buttons
let messageColour = "black";    // message colour
let topList = [];               // DoodleNet's top guesses
let testResults = [];           // AI vs AI test results 

// --------- Settings ---------
const padX = 50;                // left edge of the drawing pad
const padY = 130;               // top edge of the pad
const padSize = 400;            // pad size is 400 x 400 pixels
const rightX = padX + padSize + 40;     // left edge of everything on the right side
const resultsX = rightX + 380;          // left edge of the test results
const penSize = 12;             // player's pen thickness
const aiSize = 28;              // DoodleNet looks at 28 x 28 pixels pictures
const smallPenSize = 1.5;       // line thickness in the small pad for DoodleNet
const aiPenSize = 8;            // AI's pen thickness on the pad
const topGuesses = 3;           // how many guesses are shown
const aiScale = 0.5;            // makes AI drawing to fit on pad
const aiSpeed = 80;             // milliseconds between the AI's pen moves
const roundTime = 20;           // in seconds to draw in "You Draw"
const aiTemperature = 0.2;      // low = simple, typical drawings, high = random drawings
const testTries = 3;            // no. of times each thing is drawn in the test
const border = 15;              // white space around the drawing when it is cut out

// Words for "You Draw" game. DoodleNet knows all of these words
const gameWords = ["sun", "star", "moon", "rainbow", "eye", "door", "cactus", "house", "cloud", "cat",
                "fish", "ice_cream", "key", "ladder", "mushroom", "envelope", "candle", "apple", "umbrella"];
                
// List of things AI can draw. SketchRNN can draw this & DoodleNet knows them too
const aiWords = ["cat", "pig", "owl", "flower", "bicycle", "snail", "bee", "cactus", "whale", "duck", "rabbit",
                "crab", "butterfly", "octopus", "elephant", "pineapple", "snowflake", "strawberry"];

// URL where the model and its list of names are downloaded from
const modelUrl = "https://cdn.jsdelivr.net/gh/ml5js/ml5-data-and-models@master/models/doodlenet/model.json";
const namesUrl = "/uploads/priyanka18/doodlenet-classes.json";

// Start: runs once when the World opens
AB.world.newRun = function()
{
    ABWorld.init('lightblue'); 
    AB.headerRHS();
	setMessage("Loading the AI model, please wait...", "black");
	loadDoodleNet();
};

// Download the DoodleNet model and its list of 345 names
async function loadDoodleNet()
{
    try {
        doodleNet = await ml5.tf.loadLayersModel(modelUrl);
        const response = await fetch(namesUrl);
        classNames = await response.json();
        modelReady = true;
	    setMessage("Ready! Press You Draw or AI Draws to play.", "black");
    } catch (error) {
        setMessage("Could not load the AI model. See the console.", "red");
        console.log(error); }
}

// Runs once p5.js is ready: make the pads, buttons & guess box
function aftersetup()
{
    // Create the drawing pad and small 28 x 28 picture, "https://p5js.org/reference/p5/createGraphics/"
    pad = createGraphics(padSize, padSize);
    pad.pixelDensity(1);        // Keep the pad at exactly 400 x 400 pixels
	
	smallPad = createGraphics(aiSize, aiSize);
	smallPad.pixelDensity(1);
	clearPad();
    
    // Create the 3 buttons under the pad
    makeButton("✏️ You Draw", padX, "#2e9e5b", startRound);
	makeButton("🤖 AI Draws", padX + 150, "#7b4fd6", startAIDrawing);
	makeButton("🧽 Clear", padX + 300, "#888888", clearButton);
	
	// Guess box and button for "AI Draws" game. "https://p5js.org/reference/p5/createInput/"
	guessBox = createInput("");
	guessBox.attribute("placeholder", "What is the AI drawing?");
	guessBox.position(rightX, padY + padSize + 20);
	guessBox.style("z-index", "1000");
	guessBox.style("font-size", "16px");
	guessBox.style("padding", "10px 14px");
	guessBox.style("border", "2px solid #7b4fd6");
	guessBox.style("border-radius", "20px");
	guessBox.changed(saveGuess);
	makeButton("Guess", rightX + 235, "#e67e22", saveGuess);
	makeButton("🔬 AI vs AI Test", resultsX, "#1a3c6e", runAITest);
}

// Make a round, colourful button under the pad, "https://p5js.org/reference/p5/createButton/"
function makeButton(label, x, colour, action)
{
    const button = createButton(label);
    button.position(x, padY + padSize + 20);    // place it just under the pad
	button.style("z-index", "1000");			// keep it in front of the canvas
	button.style("background-color", colour);
	button.style("color", "white");
	button.style("border", "none");
	button.style("border-radius", "20px");
	button.style("padding", "10px 18px");
	button.style("font-size", "16px");
	button.style("cursor", "pointer");
	button.mousePressed(action);        // run the action when the button is clicked
}

// p5 runs draw() many times a second
function draw()
{
    if(!pad) { return; }	// Wait until the pad is ready
    background("lightblue");
    
    // true if mouse is on the white pad
    const onPad = (mouseX > padX && mouseX < padX + padSize) && (mouseY > padY && mouseY < padY + padSize);
    // Draw while mouse is pressed on the pad
	if(mouseIsPressed && onPad && !aiDrawing) {
	    const x1 = pmouseX - padX;
	    const y1 = pmouseY - padY;
	    const x2 = mouseX - padX;
	    const y2 = mouseY - padY;
	    pad.stroke(0);
	    pad.strokeWeight(penSize);
	    pad.line(x1, y1, x2, y2);
	    lines.push([x1, y1, x2, y2]);       // remember this line for the AI picture
	}
	image(pad, padX, padY);     // Display the pad on screen
	displayScreen();
	showGuessBars();
	showResults();

	if(roundActive) {
	    showRoundInfo();
	}
}

function clearPad()     // Clear the pad, AI's picture and guesses
{
    pad.background(255);
    smallPad.background(255);
    lines = [];
    topList = [];  
}

function clearButton()      // Does nothing while the AI is drawing
{
    if(!aiDrawing) { clearPad(); } 
}

// p5 runs this when the mouse is released
function mouseReleased()
{
    // guess only if the model is ready, a drawing on the pad, and AI is free
	if(modelReady && lines.length > 0 && !aiDrawing) {
	    guessDrawing(); }
}

// make the 28 x 28 picture and ask DoodleNet for a score
// DoodleNet was trained on 28 x 28 Quick, Draw! pictures: "https://github.com/yining1023/doodleNet"
function guessDrawing()
{
    // Find the edges of the drawing
    let minX = padSize, maxX = 0;
    let minY = padSize, maxY = 0;
    for(let i = 0; i < lines.length; i++) {
        const l = lines[i];
        minX = Math.min(minX, l[0], l[2]);
        maxX = Math.max(maxX, l[0], l[2]);
        minY = Math.min(minY, l[1], l[3]);
        maxY = Math.max(maxY, l[1], l[3]);
    }
    
    // A square around the drawing, with a small white border
    const boxSize = Math.max(maxX - minX, maxY - minY) + border * 2;
    const boxX = (minX + maxX)/2 - (boxSize/2);
    const boxY = (minY + maxY)/2 - (boxSize/2);
    
    // Redraw it into 28 x 28 picture with thin lines
    const scale = aiSize/boxSize;
    smallPad.background(255);
    smallPad.stroke(0);
    smallPad.strokeWeight(smallPenSize);
    for(let i = 0; i < lines.length; i++) {
        const l = lines[i];
        smallPad.line((l[0] - boxX) * scale, (l[1] - boxY) * scale, (l[2] - boxX) * scale, (l[3] - boxY) * scale);
    }
    
    // Change the picture into numbers and ask DoodleNet
    // TensorFlow.js documentation: "https://js.tensorflow.org/api/latest"
    const scores = ml5.tf.tidy(function () {            // tidy to free the extra tensors
        const picture = ml5.tf.browser.fromPixels(smallPad.elt, 1);         // grey picture
        const input = ml5.tf.scalar(1).sub(picture.toFloat().div(255));     // ink=1, paper=0
        return doodleNet.predict(input.reshape([1, aiSize, aiSize, 1]));
    });
    
    return scores.data().then(function (values) {
        scores.dispose();      // free used memory
        return sortGuesses(values);
    });
}

// Pair each score with its name, sort, and keep the top guesses
function sortGuesses(values)
{
    const guesses = [];
    for(let i = 0; i < values.length; i++) {
        guesses.push({label: classNames[i], confidence: values[i]});
    }
    guesses.sort(function (a,b) {return b.confidence - a.confidence; });    // Sort from high to low score
    topList = guesses.slice(0, topGuesses);                                 // top 3 for the bars
    if(roundActive) {
        checkAIGuess(guesses);                                              // did AI guessed correctly?
    }
    return guesses;
}

// -------------- "You Draw" game ------------- 
// Runs when the "You Draw" button is pressed.
function startRound()
{
    if(!modelReady || aiDrawing) { return; }       // wait until the model is ready and AI is free
    clearPad();
    testResults = [];           // hide old test results
    targetWord = gameWords[Math.floor(Math.random() * gameWords.length)];
    roundStart = millis();
    roundActive = true;
    setMessage("Draw one object! Lift the mouse for the AI to guess. Press You Draw to skip.", "black");
}

// show the word, time left, and finish round when time runs out
function showRoundInfo()
{
    const secondsPassed = (millis() - roundStart)/1000;
    const timeLeft = Math.ceil(roundTime - secondsPassed);
    
    if(timeLeft <= 0) {
        roundActive = false;
        const aiThought = (topList.length > 0) ? cleanName(topList[0].label) : "nothing";
        setMessage("⏰ Time's up! You had to draw " + cleanName(targetWord).toUpperCase() +
                  ". The AI thought it was: " + aiThought, "#d9534f");
        return;
    }
    noStroke();
    textSize(26);
    fill("#1a3c6e");
    text("Draw: "+ cleanName(targetWord).toUpperCase(), padX, padY - 15);
    
    // Timer colour changing from green -> orange -> red
    if(timeLeft > 10) {
        fill("#2e9e5b");
    } else if(timeLeft > 5) {
        fill("#f0ad4e");
    } else {
        fill("#d9534f");
    }
    text("⏱️ " + timeLeft, padX + padSize - 70, padY - 15);
}

// The AI wins, if the word is in its top guesses
function checkAIGuess(guesses)
{
    for(let i = 0; i < topGuesses; i++) {
        if(guesses[i].label === targetWord) {
            roundActive = false;
            aiScore++;
            setMessage("🎉 AI got it! It guessed your " + cleanName(targetWord) + ".", "#2e9e5b");
            return; }
    }
}
// -------------- End of "You Draw" game ------------- 

// -------------- "AI Draws" game -------------
// sketchRNN sends one pen move at a time: { dx, dy, pen }

// Runs when the "AI Draws" button is pressed: pick a thing and load its model
function startAIDrawing()
{
    if(!modelReady || aiDrawing) { return; }        // wait until DoodleNet is ready and AI is free
    clearPad();
    testResults = [];
    roundActive = false;        // stop any "You Draw" round
    aiDrawing = true;
    yourGuess = "";
    aiCategory = aiWords[Math.floor(Math.random() * aiWords.length)];
    setMessage("🤖 AI is getting ready to draw... ", "#7b4fd6");
    loadSketchModel(aiCategory).then(function (model) {
        sketchRNN = model;
        beginAIDrawing(); 
    });
}

// Runs when the model has loaded: show hint & start drawing
function beginAIDrawing()
{   
    nextAIDrawing(sketchRNN);
    setMessage("🤖 AI is drawing... Hint: starts with " + aiCategory[0].toUpperCase() +
              ", " + aiCategory.length + " letters. Type your guess!", "#7b4fd6");
    sketchRNN.generate({ temperature: aiTemperature }, gotStroke);      // ask for the first pen move
}

// Runs each time sketchRNN sends a pen move
function gotStroke(error, stroke)
{
    if(error) {
        console.log(error);
        return;
    }
    aiStep(stroke);
    if(stroke.pen === "end") {
        guessDrawing().then(showAIResult);          // Finished, DoodleNet guesses what AI drew
    } else {
        setTimeout(function () { sketchRNN.generate({ temperature: aiTemperature }, gotStroke); }, aiSpeed);
    }
}

function saveGuess()       // Save the player's guess
{
    if (!aiDrawing || yourGuess !== "") { return; }
    yourGuess = guessBox.value().trim().toLowerCase().replaceAll(" ", "_");
    guessBox.value("");
    if(yourGuess !== "") {
        setMessage("Your guess: " + cleanName(yourGuess) + ". Let's see when the AI finishes ...", "#7b4fd6");
    }
}

// Show who guessed it correctly (player, DoodleNet, both or none)
function showAIResult(guesses)
{
    aiDrawing = false;
    const youRight = (yourGuess === aiCategory);
    const doodleRight = (guesses[0].label === aiCategory);
    if (youRight) { yourScore++; }
    if (doodleRight) { aiScore++; }
    const yourText = (yourGuess === "") ? "no guess" : cleanName(yourGuess);
    const yourMark = youRight ? " ✔️" : " ❌";
	const doodleMark = doodleRight ? " ✔️" : " ❌";
    setMessage("The AI drew: " + cleanName(aiCategory).toUpperCase() + "! You: " + yourText + yourMark +
        " DoodleNet: " + cleanName(guesses[0].label) + doodleMark, "#1a3c6e");
}

function nextAIDrawing(model)       // Start a new AI drawing on the pad
{
    clearPad();
    model.reset();
    aiX = padSize/2;
    aiY = padSize/2;
    aiPen = "down";
}

function aiStep(stroke)     // Move the AI's pen
{
    const newX = aiX + stroke.dx * aiScale;
    const newY = aiY + stroke.dy * aiScale;

    if(aiPen === "down") {
        pad.stroke(0);
        pad.strokeWeight(aiPenSize);
        pad.line(aiX, aiY, newX, newY);
        lines.push([aiX, aiY, newX, newY]);     // save it, so DoodleNet can judge it too
    }
    aiX = newX;
    aiY = newY;
    aiPen = stroke.pen;
}
// -------------- End of "AI Draws" game -------------

// -------------- Experiment: AI vs AI Test -------------
// SketchRNN draws each word 3 times, DoodleNet guesses, and test counts the no. of correct guess
async function runAITest()
{
    if(!modelReady || aiDrawing) { return; }
    roundActive = false;
    clearPad();
    aiDrawing = true;
    // disable guessBox in experiment mode: "https://p5js.org/reference/p5.Element/attribute/"
    guessBox.attribute("disabled", "");
    testResults = [];
    let totalRight = 0;
    
    for(let w=0; w < aiWords.length; w++) {
        setMessage("🔬 Testing " + aiWords[w] + " (" + (w + 1) + " of " + aiWords.length + ") ...", "#1a3c6e");
        const model = await loadSketchModel(aiWords[w]);
        let right = 0;
        for(let t = 0; t < testTries; t++) {
            nextAIDrawing(model);       // clean pad, pen in the middle
            let stroke = { pen: "down" };
            // AI draws whole picture as fast as it can
            while(stroke.pen !== "end") {
                stroke = await model.generate({ temperature: aiTemperature });  
                aiStep(stroke);
            }
            const guesses = await guessDrawing();
            if(guesses[0].label === aiWords[w]) { right++; }
        }
        totalRight = totalRight + right;
        testResults.push({ word: aiWords[w], right: right });
    }
    
    const percent = Math.round(totalRight / (aiWords.length * testTries) * 100);
    setMessage("🔬 Done! DoodleNet recognised " + percent + "% of SketchRNN's drawings.", "#1a3c6e");
    console.table(testResults);
    aiDrawing = false;
    guessBox.removeAttribute("disabled");
}

// Load a SketchRNN model once, then reuse it
function loadSketchModel(word)
{
    return new Promise(function (resolve) {
        if(sketchModels[word]) { resolve(sketchModels[word]); return; }     // already loaded, reuse it
        const model = ml5.sketchRNN(word, function () { sketchModels[word] = model; resolve(model); });
    });
}
// -------------- End of AI vs AI Test ------------- 

// -------------- Screen display ------------- 
function displayScreen()
{
    noStroke();
    // Title and question at the top
    fill("#1a3c6e");
	textSize(32);
	textStyle(BOLD);
	text("Doodle Duel: Human vs AI", padX, 50);
	textStyle(NORMAL);
	textSize(16);
	fill("#333333");
	text("Can humans and AI understand each other's drawings?", padX, 78);
	
	// The 28 x 28 picture that AI looks at
	textSize(14);
	text("What the AI sees 👀", rightX, padY - 10);
	image(smallPad, rightX, padY, 140, 140);
	
	// Scoreboard  
	fill("#1a3c6e");
	textSize(20);
	text("🧑 You: " + yourScore + " 🤖 AI: " + aiScore, rightX, padY + 180);
	
	// Message under the buttons
	fill(messageColour);
	textSize(18);
	text(messageText, padX, padY + padSize + 95);
}

function setMessage(message, colour)     // Change the message under the buttons
{
    messageText = message;
    messageColour = colour;
}

// Change model names into normal words, e.g. "ice_cream" -> "ice cream"
function cleanName(word)
{
    return word.replaceAll("_", " ");
}

// DoodleNet's top guesses as bars
function showGuessBars()
{
	if (topList.length === 0) { return; }
	noStroke();
	fill("#333333");
	textSize(16);
	text("AI guesses:", rightX, padY + 225);
	
	for (let i = 0; i < topList.length; i++) {
		const y = padY + 245 + i * 34;
		const percent = Math.round(topList[i].confidence * 100);
		fill("#ffffff");
		rect(rightX, y, 200, 24, 6);
		fill("#7b4fd6");
		rect(rightX, y, 200 * topList[i].confidence, 24, 6);
		fill("#000000");
		textSize(14);
		text(cleanName(topList[i].label) + " " + percent + "%", rightX + 210, y + 17);
	}
}

function showResults()      // Experiment results, one line per word
{
    if(testResults.length === 0) { return; }
    noStroke();
    fill("#ffffff");
    rect(resultsX - 12, padY + 72, 175, aiWords.length * 17 + 38, 12);
	fill("#1a3c6e");
	textSize(15);
	text("🔬 DoodleNet right:", resultsX, padY + 95);
	textSize(13);
	for(let i=0; i < testResults.length; i++) {
	    const result = testResults[i];
	    const line = cleanName(result.word) + ": " + result.right + " / " + testTries;
	    const y = padY + 117 + i * 17;
	    text(line, resultsX, y);
	}
}
// -------------- End of Screen display ------------- 
