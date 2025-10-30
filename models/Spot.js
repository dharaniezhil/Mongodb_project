const mongoose = require("mongoose");

const spotSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  category: { type: String },
  location: { type: String },
  // NOTE: Your original data structure might be missing latitude/longitude if they are not in the form
  // I am leaving them as required, but you might need to adjust based on your data entry flow.
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  added_by: { type: String },
  // 🚨 CORRECTED: Changed from String to Array of Strings for better data modeling
  tags: [{ type: String }], 
  image_url: { type: String },
}, { timestamps: true }); 

module.exports = mongoose.model("Spot", spotSchema);