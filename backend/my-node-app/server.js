const express = require('express');
const cors = require('cors');
const bookingRoutes = require('./routes/bookingRoutes');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json()); // Essential for parsing incoming JSON request bodies!
app.use('/api', bookingRoutes);

// Sample Route to check if server is up
app.get('/', (req, res) => {
    res.send('Campus Event Management API is running...');
});

// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server spinning on port ${PORT}`);
});