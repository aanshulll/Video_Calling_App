const express = require('express');
const app = express();
const { Server } = require('socket.io');
const { createServer } = require('http');

const httpServer = createServer(app);
const io = new Server(httpServer);

app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set('view engine', 'ejs');

// Routes
const homeRouter = require('./routes/home');
app.use('/', homeRouter);

const allUsers = {};

// Socket.IO setup
io.on('connection', (socket) => {
    console.log('✅ User connected:', socket.id);

    socket.on('set_username', (username) => {
        console.log('🟢 Username joined:', username);
        allUsers[username] = socket.id;
        io.emit('all_users', allUsers);
    });

    // Handle offer
    socket.on('offer', (data) => {
        const { from, to, offer } = data;
        console.log(`📨 Offer from ${from} to ${to}`);
        const toSocketId = allUsers[to];
        if (toSocketId) {
            io.to(toSocketId).emit('offer', { from, to, offer });
        }
    });

    // Handle answer
    socket.on('answer', (data) => {
        const { from, to, answer } = data;
        console.log(`📩 Answer from ${from} to ${to}`);
        const toSocketId = allUsers[to];
        if (toSocketId) {
            io.to(toSocketId).emit('answer', { from, to, answer });
        }
    });

    // Handle ICE candidate
    socket.on('ice_candidate', (data) => {
        const { from, to, candidate } = data;
        console.log(`❄️ ICE candidate from ${from} to ${to}`);
        const toSocketId = allUsers[to];
        if (toSocketId) {
            io.to(toSocketId).emit('ice_candidate', { from, candidate });
        }
    });
   socket.on('end_call', ({ to }) => {
  io.emit('call_ended');
});

    // Handle disconnect
    socket.on('disconnect', () => {
        for (const user in allUsers) {
            if (allUsers[user] === socket.id) {
                console.log('🔴 User disconnected:', user);
                delete allUsers[user];
                io.emit('all_users', allUsers);
                break;
            }
        }
    });
});

httpServer.listen(3000, () => {
    console.log('✅ Server is running on http://localhost:3000');
});
