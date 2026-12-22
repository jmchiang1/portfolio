three.js r187 (0.187.0), MIT licence (see LICENSE), from npm via cdn.jsdelivr.net:
- three.module.js and three.core.js are the package's minified builds (build/three.module.min.js and build/three.core.min.js), renamed because three.module.min.js imports './three.core.js'.
- RoomEnvironment.js is examples/jsm/environments/RoomEnvironment.js with its import of 'three' pointed at ./three.module.js, so no import map is needed.
Used only by footer-keyboard.js, which site.js loads when the footer comes near.
