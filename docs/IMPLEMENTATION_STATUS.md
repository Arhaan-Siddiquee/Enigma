# Enigma Studio release status

Studio opens local documents by default. The original shared canvas remains available in Classic. Existing artwork stays in its original room. The landing page is unchanged.

The current release includes a two-shape region picker, named variants and real-time WebM recording. [Testing](TESTING.md) describes the browser checks. [The feature matrix](FEATURE_MATRIX.md) records limitations for all 90 requests. None has passed every acceptance criterion.

## Work still open

- Shared documents allow editing by anyone with the link. Keep sensitive designs local.
- Simultaneous changes to the same layer can overwrite each other. Structural edits to a main component do not regenerate instance trees.
- Video encoding depends on the browser. Effects, custom fonts and external model downloads still need broader testing.
- Code synchronization works with a local file. Remote project review and server-side version history remain open.
