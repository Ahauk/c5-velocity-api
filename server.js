const express = require("express");

const app = express();
app.use(express.json({ limit: "1mb" }));

function isFiniteNumber(n) {
    return typeof n === "number" && Number.isFinite(n);
}

function round2(n) {
    // Redondeo a 2 decimales (como el ejemplo)
    return Math.round((n + Number.EPSILON) * 100) / 100;
}

function dist3(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

app.get("/", (_req, res) => {
    res.status(200).json({ ok: true, service: "c5-velocity-api" });
});

app.post("/calculate-velocity", (req, res) => {
    const coords = req.body?.coordinates;

    if (!Array.isArray(coords) || coords.length < 2) {
        return res.status(400).json({
            error: "INVALID_INPUT",
            message: "coordinates must be an array with at least 2 points",
        });
    }

    for (let i = 0; i < coords.length; i++) {
        const p = coords[i];
        const ok =
            p &&
            isFiniteNumber(p.x) &&
            isFiniteNumber(p.y) &&
            isFiniteNumber(p.z) &&
            isFiniteNumber(p.timestamp);

        if (!ok) {
            return res.status(400).json({
                error: "INVALID_INPUT",
                message: `Invalid coordinate at index ${i}. Expected numbers x,y,z,timestamp.`,
            });
        }
    }

    // IMPORTANTE: asumimos que vienen en orden, pero por seguridad ordenamos por timestamp asc
    const points = [...coords].sort((a, b) => a.timestamp - b.timestamp);

    const t0 = points[0].timestamp;
    const t1 = points[points.length - 1].timestamp;
    const dt = t1 - t0;

    if (dt <= 0) {
        return res.status(400).json({
            error: "INVALID_TIME",
            message: "Total time elapsed must be > 0 (last timestamp - first timestamp).",
        });
    }

    // Distance: suma de distancias entre puntos consecutivos
    let totalDistance = 0;
    for (let i = 1; i < points.length; i++) {
        totalDistance += dist3(points[i - 1], points[i]);
    }

    // Speed: distancia total / tiempo total
    const speed = totalDistance / dt;

    // Velocity: (end - start) / dt
    const start = points[0];
    const end = points[points.length - 1];
    const vx = (end.x - start.x) / dt;
    const vy = (end.y - start.y) / dt;
    const vz = (end.z - start.z) / dt;

    return res.status(200).json({
        distance: round2(totalDistance),
        speed: round2(speed),
        velocity: {
            x: round2(vx),
            y: round2(vy),
            z: round2(vz),
        },
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`c5-velocity-api listening on port ${PORT}`);
});
