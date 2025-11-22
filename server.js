const express = require('express');
const path = require('path');
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
require('dotenv').config(); // Load environment variables (like MONGO_URI)

const app = express();
const PORT = 3000;

// --- MongoDB Configuration ---

// ⚠️ IMPORTANT: REPLACE THIS PLACEHOLDER WITH YOUR ACTUAL MONGODB ATLAS URI
const MONGO_URI ="mongodb+srv://souradeep050507_db_user:7678@htmlnew.kit8s1f.mongodb.net/foodAuth?retryWrites=true&w=majority"; 
const DB_NAME = "foodAuth";
const COLLECTION_NAME = "users";

let db;

// Function to connect to MongoDB Atlas
async function connectToMongo() {
    try {
        const client = new MongoClient(MONGO_URI);
        await client.connect();
        db = client.db(DB_NAME);
        console.log("Successfully connected to MongoDB Atlas!");
    } catch (error) {
        console.error("MongoDB Connection Error:", error);
        process.exit(1); // Exit process if connection fails
    }
}

// Connect to Mongo before starting the server
connectToMongo();

// --- Express Middleware ---
app.use(express.json()); // To parse JSON bodies from API requests
app.use(express.static(path.join(__dirname, 'public'))); // Serve static files

// --- API Routes for Authentication ---

// 1. Sign Up Endpoint
app.post('/api/signup', async (req, res) => {
    if (!db) return res.status(503).json({ success: false, message: "Database not connected." });
    
    const { username, password } = req.body;

    if (!username || !password || password.length < 6) {
        return res.status(400).json({ success: false, message: "Invalid input. Username and password (min 6 chars) are required." });
    }

    try {
        // Check if user already exists
        const existingUser = await db.collection(COLLECTION_NAME).findOne({ username });
        if (existingUser) {
            return res.status(409).json({ success: false, message: "Username already taken." });
        }

        // Hash the password securely
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert new user into MongoDB
        const result = await db.collection(COLLECTION_NAME).insertOne({
            username: username,
            passwordHash: hashedPassword,
            createdAt: new Date(),
        });

        // Respond with success
        res.status(201).json({ success: true, message: "Registration successful!" });

    } catch (error) {
        console.error("Signup API Error:", error);
        res.status(500).json({ success: false, message: "Internal server error during registration." });
    }
});

// 2. Login Endpoint
app.post('/api/login', async (req, res) => {
    if (!db) return res.status(503).json({ success: false, message: "Database not connected." });
    
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: "Username and password are required." });
    }

    try {
        // Find user by username
        const user = await db.collection(COLLECTION_NAME).findOne({ username });

        if (!user) {
            return res.status(401).json({ success: false, message: "Invalid username or password." });
        }

        // Compare provided password with stored hash
        const isMatch = await bcrypt.compare(password, user.passwordHash);

        if (isMatch) {
            // For a production app, you would generate a JWT here. 
            // For this simulation, we just send a success message.
            res.status(200).json({ 
                success: true, 
                message: "Login successful! Welcome.",
                username: user.username,
                // In a real app, you would send a token here
            });
        } else {
            res.status(401).json({ success: false, message: "Invalid username or password." });
        }

    } catch (error) {
        console.error("Login API Error:", error);
        res.status(500).json({ success: false, message: "Internal server error during login." });
    }
});


// Simple route to explicitly load the main application page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server running successfully at http://localhost:${PORT}`);
    console.log(`Go to this address in your browser to view the app.`);
});