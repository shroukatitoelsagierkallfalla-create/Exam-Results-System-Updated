
const http = require("http");
const { URL } = require("url");

// Generate 100,000 student records
const students = [];

for (let i = 1; i <= 100000; i++) {
    students.push({
        seatNumber: String(1000 + i),
        nationalId: String(10000000000000 + i),
        name: `Student ${i}`,
        grade: 70 + (i % 31)
    });
}
// Create a Map for faster student lookup
const studentsMap = new Map(
    students.map(student => [
        `${student.seatNumber}-${student.nationalId}`,
        student
    ])
);

// Find a student's result using Map
function getStudentResult(seatNumber, nationalId) {
    const key = `${seatNumber}-${nationalId}`;
    return studentsMap.get(key);
}

// Validate imported results
function validateResults(records) {
    const errors = [];
    const usedSeats = new Set();

    records.forEach((record, index) => {
        if (!record.seatNumber || !record.nationalId || !record.name) {
            errors.push(`Record ${index + 1}: Missing information`);
        }

        if (
            typeof record.grade !== "number" ||
            record.grade < 0 ||
            record.grade > 100
        ) {
            errors.push(`Record ${index + 1}: Invalid grade`);
        }

        if (record.seatNumber) {
            if (usedSeats.has(record.seatNumber)) {
                errors.push(`Record ${index + 1}: Duplicate seat number`);
            }

            usedSeats.add(record.seatNumber);
        }
    });

    return {
        valid: errors.length === 0,
        totalRecords: records.length,
        errors
    };
}

// Track failed login attempts per IP address and seat number.
// After 5 consecutive failures, block that pair for 60 seconds.
const loginAttempts = new Map();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 60 * 1000;

// Create HTTP server
const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    res.setHeader("Content-Type", "application/json");

    if (req.method === "GET" && url.pathname === "/result") {
        const seatNumber = url.searchParams.get("seatNumber");
        const nationalId = url.searchParams.get("nationalId");
        const clientIp = req.socket.remoteAddress || "unknown";
        const attemptKey = `${clientIp}:${seatNumber || "missing-seat-number"}`;
        const now = Date.now();
        const attemptData = loginAttempts.get(attemptKey);

        // Reject requests while the temporary lockout is active.
        if (attemptData && attemptData.lockedUntil > now) {
            const retryAfterSeconds = Math.ceil((attemptData.lockedUntil - now) / 1000);
            res.writeHead(429);
            return res.end(JSON.stringify({
                success: false,
                message: "Too many failed attempts. Try again later.",
                retryAfterSeconds
            }));
        }

        // Start a fresh attempt window after an expired lockout.
        if (attemptData && attemptData.lockedUntil && attemptData.lockedUntil <= now) {
            loginAttempts.delete(attemptKey);
        }

        const student = getStudentResult(seatNumber, nationalId);

        if (!student) {
            const currentAttempts = loginAttempts.get(attemptKey) || { count: 0, lockedUntil: 0 };
            currentAttempts.count += 1;

            if (currentAttempts.count >= MAX_FAILED_ATTEMPTS) {
                currentAttempts.lockedUntil = now + LOCKOUT_DURATION_MS;
            }

            loginAttempts.set(attemptKey, currentAttempts);

            res.writeHead(404);
            return res.end(JSON.stringify({
                success: false,
                message: "Student not found or invalid information",
                remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - currentAttempts.count)
            }));
        }

        // A successful login clears the consecutive failed-attempt counter.
        loginAttempts.delete(attemptKey);

        res.writeHead(200);
        return res.end(JSON.stringify({
            success: true,
            result: student
        }));
    }

    if (req.method === "GET" && url.pathname === "/validate") {
        const sampleRecords = [
            {
                seatNumber: "2001",
                nationalId: "45678901234567",
                name: "Sara Ahmed",
                grade: 90
            },
            {
                seatNumber: "2002",
                nationalId: "56789012345678",
                name: "Ali Hassan",
                grade: 110
            }
        ];

        const validation = validateResults(sampleRecords);

        res.writeHead(200);
        return res.end(JSON.stringify(validation));
    }

    res.writeHead(404);
    res.end(JSON.stringify({
        success: false,
        message: "Route not found"
    }));
});

const PORT = 3000;

server.listen(PORT, () => {
    console.log(`Exam Results System running at http://localhost:${PORT}`);
});
