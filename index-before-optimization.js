const http = require("http");
const { URL } = require("url");

// Sample student records
const students = [
    {
        seatNumber: "1001",
        nationalId: "12345678901234",
        name: "Ahmed Ali",
        grade: 85
    },
    {
        seatNumber: "1002",
        nationalId: "23456789012345",
        name: "Mona Hassan",
        grade: 92
    },
    {
        seatNumber: "1003",
        nationalId: "34567890123456",
        name: "Omar Mohamed",
        grade: 76
    }
];

// Find a student's result
function getStudentResult(seatNumber, nationalId) {
    return students.find(student =>
        student.seatNumber === seatNumber &&
        student.nationalId === nationalId
    );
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

// Create HTTP server
const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    res.setHeader("Content-Type", "application/json");

    if (req.method === "GET" && url.pathname === "/result") {
        const seatNumber = url.searchParams.get("seatNumber");
        const nationalId = url.searchParams.get("nationalId");

        const student = getStudentResult(seatNumber, nationalId);

        if (!student) {
            res.writeHead(404);
            return res.end(JSON.stringify({
                success: false,
                message: "Student not found or invalid information"
            }));
        }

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
