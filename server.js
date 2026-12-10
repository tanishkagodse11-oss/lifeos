
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const supabase = require("./supabase");

const app = express();
const PORT = 5050;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("LifeOS backend is running!");
});

app.get("/api/health", (req, res) => {
    res.json({ status: "healthy" });
});

app.get("/api/test-database", async (req, res) => {
    console.log("Database test route reached!");

    try {
        const { error } = await supabase
            .from("lifeos_test")
            .select("id")
            .limit(1);

        if (error) throw error;

        res.json({
            connected: true,
            message: "LifeOS database connection successful!"
        });
    } catch (error) {
        console.error("Supabase error:", error.message);

        res.status(500).json({
            connected: false,
            message: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`LifeOS server running at http://localhost:${PORT}`);
});
