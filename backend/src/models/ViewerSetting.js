import mongoose from 'mongoose';

const hotspotSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 300 },
    position: {
      type: [Number],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 3,
        message: 'Hotspot position must be an [x, y, z] coordinate array.',
      },
      required: true,
    },
  },
  { _id: false }
);

const viewerSettingSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      default: 'Viewer Snapshot',
      maxlength: 80,
    },
    backgroundColor: {
      type: String,
      required: [true, 'Background color is required'],
      trim: true,
      match: [/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, 'Must be a valid hex color'],
    },
    wireframeMode: {
      type: Boolean,
      required: true,
      default: false,
    },
    modelUrl: {
      type: String,
      default: '',
      trim: true,
    },
    materialPreset: {
      type: String,
      enum: ['original', 'matte', 'metallic', 'glossy', 'ceramic'],
      default: 'original',
    },
    materialColor: {
      type: String,
      default: '',
      trim: true,
    },
    hdriEnvironment: {
      type: String,
      enum: ['none', 'studio', 'sunset', 'warehouse'],
      default: 'studio',
    },
    hotspots: {
      type: [hotspotSchema],
      default: [],
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

const ViewerSetting = mongoose.model('ViewerSetting', viewerSettingSchema);

export default ViewerSetting;
