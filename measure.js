
const http = require("http");
const { performance } = require("perf_hooks");

const TOTAL_REQUESTS = 1000;
const URL_TO_TEST =
    "http://localhost:3000/result?seatNumber=101000&nationalId=10000000100000";

async function measurePerformance() {
    const startTime = performance.now();

    let successfulRequests = 0;
    let failedRequests = 0;

    for (let i = 0; i < TOTAL_REQUESTS; i++) {
        try {
            await new Promise((resolve, reject) => {
                http.get(URL_TO_TEST, (res) => {
                    res.resume();

                    if (res.statusCode === 200) {
                        successfulRequests++;
                    } else {
                        failedRequests++;
                    }

                    res.on("end", resolve);
                }).on("error", reject);
            });
        } catch (error) {
            failedRequests++;
        }
    }

    const endTime = performance.now();
    const totalTime = endTime - startTime;

    console.log("===== Performance Measurement =====");
    console.log(`Total Requests: ${TOTAL_REQUESTS}`);
    console.log(`Successful Requests: ${successfulRequests}`);
    console.log(`Failed Requests: ${failedRequests}`);
    console.log(`Total Time: ${totalTime.toFixed(2)} ms`);
    console.log(
        `Average Response Time: ${(totalTime / TOTAL_REQUESTS).toFixed(2)} ms`
    );
    console.log(
        `Requests Per Second: ${(TOTAL_REQUESTS / (totalTime / 1000)).toFixed(2)}`
    );
}

measurePerformance();
