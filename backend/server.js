const express = require("express");

const app = express();

const PORT = 5000;

app.get("/", (req, res) =>{
	res.send("VCCS Backend is running!");
});

app.listen(PORT, () => {
	console.log("VCCS server running on port " + PORT);
});
