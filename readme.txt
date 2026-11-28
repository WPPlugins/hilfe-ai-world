=== HILFE AI WORLD ===
Tags: game, camera, fitness, shortcode, block
Requires at least: 6.5
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 0.1.5.2
License: GPL-3.0-or-later
License URI: https://www.gnu.org/licenses/gpl-3.0.html

Play REVO CATCH MINI, a camera-based upper-body catch game with touch and keyboard practice.

== Description ==

Add REVO CATCH MINI to a page, match the targets with your hands, and play for 30, 45, or 60 seconds. Set a theme, accent color, background image, targets, and difficulty in WordPress.

The free edition includes the game, practice, design settings, and TV display. A HILFE account or cloud subscription is not required. The TV display uses the same device and camera as the game, with larger indicators and browser fullscreen where supported.

== Installation ==

1. Upload the ZIP under Plugins > Add New Plugin and activate HILFE AI WORLD.
2. Open HILFE AI WORLD and select Create a game page.
3. Publish the draft in WordPress.
4. Open the page over HTTPS. Choose Play with camera and grant permission, or choose Practice with touch or keyboard.

To add the game to an existing page, insert the REVO CATCH MINI block or use `[hilfe_ai_world]`. Choose TV display in the block or use `[hilfe_ai_world mode="tv"]`.

== Frequently Asked Questions ==

= Does the plugin upload camera data or require an external service? =

No. Camera permission is requested when the visitor selects camera play. Frames and pose landmarks are processed in the browser using the pose model and JavaScript assets served by the WordPress site. The game does not request microphone access, record media, send frames or scores to a service, or set tracking cookies. Game results are held in memory for the current page session.

= Can I play without a camera? =

Yes. Press Space, tap the playfield, or press Catch while the target is in its timing window. Camera play requires a secure context and compatible browser. For TV play, connect the playing device to the TV and use fullscreen or system mirroring.

= What data remains when the plugin is removed? =

Disabling the plugin keeps your design settings and game pages. Deleting the plugin through WordPress removes its settings and stored links to generated pages. WordPress pages and media attachments remain. Remove the game block or shortcode from any page you keep.

= Where can I find and edit the game source? =

The installed files are the source used by the game. Edit assets/mini/engine.js for pose readiness and round scoring, and assets/mini/catch-core.js for coordinate normalization and catch detection. The other game modules are under assets/, and the block editor source is in blocks/game/. WordPress serves these files directly. To package an edit, ZIP the hilfe-ai-world/ directory with its files inside. The plugin's own scripts and styles require no compilation or minification.

= How are translations delivered? =

The plugin uses the hilfe-ai-world text domain. WordPress loads available language packs for the site language, including translations for the block editor. The original English strings are used until a language pack is available.

= Where are the pose runtime and model from? =

The game uses Google MoveNet SinglePose Lightning v4 with TensorFlow.js 4.22.0. The model and runtime are served by the WordPress site. Camera play prefers WebGL and can initialize with the CPU backend if WebGL is unavailable. Touch and keyboard practice remain available.

The files `assets/vendor/movenet-lightning-v4/group1-shard1of2.bin` and `group1-shard2of2.bin` are the two required, unmodified model-weight shards referenced by the adjacent `model.json`. Both files are necessary for local pose detection. Keeping them in the plugin lets camera frames remain on the visitor's device and avoids downloading executable code or model data from an external service. Removing either shard makes camera play fail. Checksums, upstream provenance, and Apache 2.0 terms are included with the plugin.

* Model and Apache 2.0 terms: https://www.kaggle.com/models/google/movenet/tfJs/singlepose-lightning/4
* Runtime source and build tools: https://github.com/tensorflow/tfjs/tree/tfjs-v4.22.0
* Pinned runtime package and source map: https://www.npmjs.com/package/@tensorflow/tfjs/v/4.22.0
* Unminified browser module: https://unpkg.com/@tensorflow/tfjs@4.22.0/dist/tf.fesm.js
* Bundled notices, checksums and license texts: assets/vendor/THIRD-PARTY-NOTICES.txt, assets/vendor/provenance.json and assets/vendor/licenses/.

== Screenshots ==

1. The WordPress design editor and game preview.
2. A practice round in browser fullscreen.

== Changelog ==

= 0.1.5.2 =
* Use a distinct `hilfaiwo` prefix for PHP functions, settings, options, actions, transients, script handles, and localized JavaScript data.
* Document the two required local MoveNet model-weight shards and their role in private on-device pose detection.

= 0.1.5.1 =
* Ship readable game sources and document their locations.
* Use WordPress language packs for the game, admin screens, and block editor.

= 0.1.5 =
* Switch camera tracking to the locally bundled MoveNet SinglePose Lightning v4 model and TensorFlow.js.
* Process one camera frame at a time and release model resources after the round.
* Include the fixed-version model, runtime and dependency license notices.

= 0.1.4 =
* Show separate recovery steps for blocked page permissions, denied access, missing cameras, and unavailable camera streams.

= 0.1.3 =
* Retry pose detection with the bundled scalar WASM if the local SIMD path is unavailable or blocked.
* Reject invalid WASM delta headers before allocating the reconstructed binary.

= 0.1.2 =
* Reduced the installation ZIP using a lossless delta for the SIMD WASM, with the same model and inference binaries.
* Aligned targets with the detected left and right shoulders in the mirrored camera view.
* Documented the camera flow and data retention when the plugin is disabled or deleted.
* Added cleanup of the plugin's own settings on uninstall, while keeping WordPress pages and media.

= 0.1.1 =
* Added a dynamic Gutenberg block for game and TV display while preserving shortcode placement.
* Added a direct setup link after activation and created new game drafts with the Gutenberg block.
* Fixed keyboard focus and miss classification in practice. Camera mode waits for a visible upper body and releases the camera when setup is cancelled.
* Added English and Japanese product strings, installation and privacy documentation.

= 0.1.0 =
* Initial standalone REVO CATCH MINI game, design settings, shortcode and TV display.
