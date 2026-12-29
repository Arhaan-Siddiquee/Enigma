# Enigma Studio release status

Studio opens local documents by default. Cloud collaboration requires a verified account and an accepted invitation for each additional editor. Owners can enable public viewing. The old shared canvas has been disconnected without moving its data.

The current release includes a two-shape region picker, named variants and real-time WebM recording. [Testing](TESTING.md) describes the browser checks. [The feature matrix](FEATURE_MATRIX.md) records limitations for all 90 requests. None has passed every acceptance criterion.

## Work still open

- Invitations are delivered in the app. Notification email and persistent cloud version history are not available.
- Simultaneous changes to the same layer can overwrite each other. Structural edits to a main component do not regenerate instance trees.
- Video encoding depends on the browser. Effects, custom fonts and external model downloads still need broader testing.
- Code synchronization works with a local file. Remote project review remains open.
