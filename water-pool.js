/**
 * A-Frame component: animated water surface with vertex wave motion.
 * Use on an a-plane with geometry widthSegments/heightSegments for smooth waves.
 */
AFRAME.registerComponent('water-wave', {
  schema: {
    amplitude: { type: 'number', default: 0.04 },
    speed:     { type: 'number', default: 1.2 },
    scale:     { type: 'number', default: 2 },
    // Performance: update at most this often (ms)
    maxFps:    { type: 'number', default: 30 }
  },

  init: function () {
    this.updateGeometry = this.updateGeometry.bind(this);
    this.el.addEventListener('object3dset', this.updateGeometry);
    var self = this;
    setTimeout(function () { self.updateGeometry(); }, 0);
    this._lastUpdate = 0;
  },

  updateGeometry: function () {
    var mesh = this.el.getObject3D('mesh');
    if (!mesh || !mesh.geometry) return;
    this.geometry = mesh.geometry;
    if (!this.geometry.attributes.position) return;
    this.positionAttr = this.geometry.attributes.position;
  },

  tick: function (time) {
    if (!this.positionAttr) return;
    var minDt = 1000 / Math.max(1, this.data.maxFps);
    if (time - this._lastUpdate < minDt) return;
    this._lastUpdate = time;

    var data = this.data;
    var amp = data.amplitude;
    var speed = data.speed * 0.001;
    var scale = data.scale;
    var positions = this.positionAttr.array;
    var len = positions.length;

    for (var i = 0; i < len; i += 3) {
      var x = positions[i];
      var y = positions[i + 1];
      var t = time * speed;
      var wave = Math.sin(x * scale + t) * Math.cos(y * scale + t * 0.7);
      positions[i + 2] = amp * wave;
    }
    this.positionAttr.needsUpdate = true;
  },

  remove: function () {
    this.el.removeEventListener('object3dset', this.updateGeometry);
  }
});

/**
 * Improves texture sharpness at grazing angles (VR-friendly).
 * Attach to any entity with a material/texture map.
 */
AFRAME.registerComponent('texture-quality', {
  schema: {
    anisotropy: { type: 'number', default: 8 }
  },

  init: function () {
    this._apply = this._apply.bind(this);
    this.el.addEventListener('materialtextureloaded', this._apply);
    this.el.addEventListener('materialloaded', this._apply);
  },

  _apply: function (evt) {
    var mesh = this.el.getObject3D('mesh');
    var renderer = this.el.sceneEl && this.el.sceneEl.renderer;
    if (!mesh || !renderer) return;

    var maxAniso = renderer.capabilities.getMaxAnisotropy();
    var desired = Math.min(this.data.anisotropy, maxAniso);

    mesh.traverse(function (node) {
      if (!node.material) return;
      var mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach(function (m) {
        if (m.map) {
          m.map.anisotropy = desired;
          m.map.needsUpdate = true;
        }
      });
    });
  }
});

/**
 * A-Frame component: gentle bobbing and drifting for pool floats.
 * Use on entities inside the pool (beach balls, rings, etc.).
 */
AFRAME.registerComponent('float-bob', {
  schema: {
    bobHeight: { type: 'number', default: 0.03 },
    bobSpeed:  { type: 'number', default: 1.5 },
    driftSpeed: { type: 'number', default: 0.00015 },
    driftRadius: { type: 'number', default: 0.6 },
    phase: { type: 'number', default: 0 }
  },

  init: function () {
    var p = this.el.getAttribute('position');
    this.startX = p && p.x != null ? p.x : 0;
    this.startY = p && p.y != null ? p.y : 0;
    this.startZ = p && p.z != null ? p.z : 0;
  },

  tick: function (time) {
    var data = this.data;
    var t = time * 0.001;
    var bob = Math.sin(t * data.bobSpeed + data.phase) * data.bobHeight;
    var driftX = Math.sin(t * data.driftSpeed + data.phase * 2) * data.driftRadius;
    var driftZ = Math.cos(t * data.driftSpeed * 0.8 + data.phase * 1.5) * data.driftRadius;
    this.el.setAttribute('position', {
      x: this.startX + driftX,
      y: this.startY + bob,
      z: this.startZ + driftZ
    });
  }
});
