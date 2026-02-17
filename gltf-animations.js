/**
 * Component to play GLTF animations automatically
 * Uses A-Frame's built-in animation-mixer or creates custom mixer
 */
AFRAME.registerComponent('gltf-animation', {
  schema: {
    clip: { type: 'string', default: '*' },
    loop: { type: 'string', default: 'repeat' },
    timeScale: { type: 'number', default: 1 }
  },

  init: function () {
    this.mixer = null;
    this.animations = [];
    this.el.addEventListener('model-loaded', this.setupMixer.bind(this));
    // Also try on object3dset in case model loads differently
    this.el.addEventListener('object3dset', this.setupMixer.bind(this));
  },

  setupMixer: function () {
    var model = this.el.getObject3D('mesh');
    if (!model || this.mixer) return;
    
    var animations = [];
    model.traverse(function (node) {
      if (node.animations && node.animations.length) {
        animations = node.animations;
      }
    });

    if (animations.length) {
      this.mixer = new THREE.AnimationMixer(model);
      var clip = this.data.clip === '*' ? animations[0] : 
                 THREE.AnimationClip.findByName(animations, this.data.clip);
      
      if (clip) {
        var action = this.mixer.clipAction(clip);
        if (this.data.loop === 'repeat') {
          action.setLoop(THREE.LoopRepeat);
        } else {
          action.setLoop(THREE.LoopOnce);
        }
        action.timeScale = this.data.timeScale;
        action.play();
      }
    }
  },

  tick: function (t, dt) {
    if (this.mixer && !isNaN(dt)) {
      this.mixer.update(dt / 1000);
    }
  }
});
