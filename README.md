# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Trump options

No Trump is disabled by default. Enable it under Setup > Trumps to include
rounds with no trump suit, and use the arrows or drag handle to set its place
in the rotation. Existing saved trump selections remain unchanged.

## Voice control

Voice control is off by default. Enable it under Setup > Voice control (Chrome,
Edge or Safari). During a game, tap **Start** once and put the phone down: the
app announces each round, asks every player for their bid, locks the screen
while cards are played, then listens for "results", asks who missed and starts
the next round when you say "yes". Say "undo", "repeat", "status" or
"stop listening" at any time. The screen is kept awake while voice control is on.

### Wake word

So table talk doesn't change bids or results, the app only responds to commands
that include the wake word ("Jarvis" by default; change it or turn it off under
Setup > Voice control):

- Say it together with the command: "Jarvis, Carol two", "Jarvis, results".
- Or say just "Jarvis", wait for the chime, then give the command within a few seconds.
- Right after the app asks a question ("Bob?", "Who missed?", "Is that right?") you can
  answer without the wake word for a few seconds. A bar under the voice panel shows
  how long it is still listening.

Anything else is ignored and shown as "Ignored" in the voice panel.

## Fixing a finished round

Mistakes happen. Tap a round (or any score in it) on the scoreboard, or tap the
history button on the game screen, to change that round's bids or who made or
missed their bid. Scores and totals are recalculated, and edited rounds are marked
with a pencil on the scorecard.

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
