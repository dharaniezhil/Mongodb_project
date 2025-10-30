// ========================
// ⚡ COMPLETE AND CORRECTED BACKEND CODE (app.js or server.js) ⚡
// ========================
const express = require("express");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const methodOverride = require("method-override");
const Spot = require("./models/Spot"); // your Mongoose schema
const path = require("path");
const cors = require("cors");

const app = express();

// ========================
// 2️⃣ Middleware setup
// ========================
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json()); 
app.use(cors()); 
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// 🌟 METHOD OVERRIDE: Must be used before any routes that use PUT/DELETE
app.use(methodOverride("_method")); 

// ========================
// 3️⃣ Connect to MongoDB
// ========================
mongoose.connect("mongodb://localhost:27017/forgottenCornersDB", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => console.log("✅ MongoDB connected successfully"))
    .catch(err => console.log("❌ MongoDB connection error:", err));


// ... (API ROUTES and other GET/DELETE routes remain the same) ...


// ===================================
// 5️⃣ EJS ROUTES (All consolidated and corrected)
// ===================================

// Home page (renders EJS with filtering capability)
// 🎯 CORRECTED: Replaced the simple/duplicate app.get("/") with the robust filter logic
app.get("/", async (req, res) => {
    try {
        // 1. Initialize an empty query object for Mongoose
        const filterQuery = {};
        let searchTerm = '';
        let filterCategory = '';
        let hasSearchTerm = false;

        // 2. Handle Search Query (by Name or Description)
        if (req.query.search && req.query.search.trim() !== '') {
            searchTerm = req.query.search.trim();
            hasSearchTerm = true;
            
            const regex = new RegExp(searchTerm, 'i');

            // Set the $or operator for name OR description search
            filterQuery.$or = [
                { name: { $regex: regex } },
                { description: { $regex: regex } }
            ];
        }

        // 3. Handle Category Filter
        if (req.query.category && req.query.category.trim() !== '') {
            filterCategory = req.query.category.trim();
            
            // If a search term exists, we combine with $and
            if (hasSearchTerm) {
                // Use $and to combine the search ($or) and category filter
                filterQuery.$and = [
                    { $or: filterQuery.$or }, // The existing search part
                    { category: filterCategory } // The exact category part
                ];
                delete filterQuery.$or; // Remove the temporary $or property

            } else {
                // If only filtering by category, set it directly
                filterQuery.category = filterCategory;
            }
        }
        
        // 4. Fetch spots using the final constructed filterQuery
        const spots = await Spot.find(filterQuery);

        // 5. Render the index page, passing the fetched spots and the current filter/search values
        res.render("index", { 
            spots,
            searchTerm,     
            filterCategory  
        });

    } catch (err) {
        console.error("Error fetching spots:", err);
        res.status(500).send("Server error fetching spots");
    }
});


// Add Spot page (EJS)
app.get("/add", (req, res) => {
    res.render("addSpot");
});

// Edit spot page (EJS)
app.get("/edit/:id", async (req, res) => {
    try {
        const spot = await Spot.findById(req.params.id);
        if (!spot) return res.status(404).send("Spot not found");
        res.render("editSpot", { spot });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error fetching spot");
    }
});

// 🎯 Handles the PUT request for update (UPDATED to handle Latitude/Longitude)
app.put("/edit/:id", async (req, res) => {
    try {
        const id = req.params.id;
        
        // Prepare the update object from form data
        const updateData = {
            name: req.body.name,
            description: req.body.description,
            category: req.body.category,
            location: req.body.location,
            
            // 🎯 NEW: Parse coordinates from hidden inputs
            latitude: parseFloat(req.body.latitude), 
            longitude: parseFloat(req.body.longitude),

            // Convert comma-separated string of tags back into an array
            tags: req.body.tags ? req.body.tags.split(',').map(tag => tag.trim()) : [],
            image_url: req.body.image_url,
            added_by: req.body.added_by
        };

        // Find and update the document
        const updatedSpot = await Spot.findByIdAndUpdate(id, updateData, { 
            new: true,           // Return the new, updated document
            runValidators: true  // Ensure schema validations are run
        });

        if (!updatedSpot) {
            return res.status(404).send("Spot not found");
        }

        // Redirect to home page or the detail page
        res.redirect("/"); 

    } catch (err) {
        console.error("Error updating spot:", err);
        res.status(500).send("Error updating spot");
    }
});


// Delete spot (EJS)
app.get("/delete/:id", async (req, res) => {
    try {
        await Spot.findByIdAndDelete(req.params.id);
        res.redirect("/");
    } catch (err) {
        console.error(err);
        res.status(500).send("Error deleting spot");
    }
});


// This route handles the creation of a new spot from the /add form submission (Unchanged from your working code)
app.post("/add", async (req, res) => {
    try {
        // Destructure all fields, including the now-present latitude and longitude
        const { 
            name, 
            description, 
            category, 
            location, 
            tags, 
            image_url, 
            added_by,
            latitude,   // Received as a string
            longitude   // Received as a string
        } = req.body;
        
        // Prepare the data object for Mongoose
        const newSpotData = {
            name,
            description,
            category,
            location,
            // 🎯 CRITICAL: Convert string inputs to Numbers using parseFloat() 
            latitude: parseFloat(latitude), 
            longitude: parseFloat(longitude),
            // Convert comma-separated tags string to an array
            tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
            image_url,
            added_by
        };

        // 1. Create a new Mongoose document instance
        const newSpot = new Spot(newSpotData);
        
        // 2. Save the new spot to MongoDB
        await newSpot.save();

        // 3. Redirect to the home page after successful creation
        res.redirect("/"); 

    } catch (err) {
        // 4. Handle Mongoose validation errors
        console.error("Error creating new spot:", err);

        if (err.name === 'ValidationError') {
             // Provides specific Mongoose error details (e.g., if a required field is still empty)
             return res.status(400).send(`Validation failed: ${err.message}. Please check all required fields.`);
        }
        
        res.status(500).send("Error adding new spot (Server Error).");
    }
});


// ========================
// 6️⃣ Start server
// ========================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});