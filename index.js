const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const fs = require('fs');
const path = require('path');

const app = express();


app.use(express.json()); 
app.use(cors()); 


const USERS_FILE = path.join(__dirname, 'users.json');
const TASKS_FILE = path.join(__dirname, 'tasks.json');


const readUsers = () => {
    try {
        if (!fs.existsSync(USERS_FILE)) {
            console.log("Users file not found, returning empty array.");
            return [];
        }
        const data = fs.readFileSync(USERS_FILE);
        console.log("Read users from file, length:", data.length);
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading users file:", err);
        return [];
    }
};

const writeUsers = (users) => {
    try {
        fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
        console.log("Wrote users to file, count:", users.length);
    } catch (err) {
        console.error("Error writing users file:", err);
    }
};

const readTasks = () => {
    try {
        if (!fs.existsSync(TASKS_FILE)) {
            return [];
        }
        const data = fs.readFileSync(TASKS_FILE);
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading tasks file:", err);
        return [];
    }
};

const writeTasks = (tasks) => {
    try {
        fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2));
    } catch (err) {
        console.error("Error writing tasks file:", err);
    }
};



// register route

app.post('/register', async (req, res) => {
    try {
        const { email, password } = req.body;
        console.log("Registering user:", email);

        
        if (!email || !password) {
            return res.status(400).json({ message: "Email and Password are required!" });
        }

        const users = readUsers();
        console.log("Current users count:", users.length);
        const userExists = users.find(u => u.email === email);
        console.log("User exists?", !!userExists);
        if (userExists) {
            return res.status(400).json({ message: "User already exists! Is email par account bana hua hai." });
        }

      
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

       
        const newUser = { email, password: hashedPassword };
        users.push(newUser);
        writeUsers(users);

        console.log("New User Created:", newUser);
        
        res.status(201).json({ message: "User registered successfully!", user: email });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error!" });
    }
});

//login route
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const users = readUsers();
        const user = users.find(u => u.email === email);

        if (!user) {
            return res.status(400).json({ message: "User nahi mila! Pehle Signup karein." });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Ghalat Password! Dobara koshish karein." });
        }

        const token = jwt.sign({ email: user.email }, "SecretKey123", { expiresIn: '1h' });

        res.json({ 
            message: "Login Successful!", 
            token: token 
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Server mein masla hai." });
    }
});

app.get('/tasks', (req, res) => {
    const tasks = readTasks();
    res.json(tasks);
});

app.post('/tasks', (req, res) => {
    const { text, category, date } = req.body;
    if (!text) return res.status(400).json({ message: "Task text is required!" });

    const tasks = readTasks();
    const newTask = {
        id: Date.now(),
        text,
        category: category || "Personal",
        completed: false,
        date: date || new Date().toISOString().split("T")[0]
    };
    tasks.push(newTask);
    writeTasks(tasks);
    res.status(201).json(newTask);
});

app.put('/tasks/:id', (req, res) => {
    const { id } = req.params;
    const tasks = readTasks();
    const index = tasks.findIndex(t => t.id === parseInt(id));
    
    if (index === -1) return res.status(404).json({ message: "Task not found!" });

    tasks[index].completed = !tasks[index].completed;
    writeTasks(tasks);
    res.json(tasks[index]);
});

app.delete('/tasks/:id', (req, res) => {
    const { id } = req.params;
    let tasks = readTasks();
    tasks = tasks.filter(t => t.id !== parseInt(id));
    writeTasks(tasks);
    res.json({ message: "Task deleted successfully!" });
});

app.get('/', (req, res) => {
    res.send("Server is running perfectly!");
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port: ${PORT}`);
});