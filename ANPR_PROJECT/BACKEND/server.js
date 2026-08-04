console.log("=== ANPR SERVER STARTED ===");

const express = require("express");
const cors = require("cors");
const oracledb = require("oracledb");

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

const app = express();
app.use(cors());
app.use(express.json());

async function getConnection() {
    return await oracledb.getConnection({
        user: "oiltestogra",
        password: "oiltestogra123",
        connectString: "172.16.10.23:1521/arldb"
    });
}

app.get("/", (req, res) => res.send("Backend is working"));

app.get("/api/anpr", async (req, res) => {

    let connection;

    try {

        connection = await getConnection();

        // Default to today if no date provided
        let selectedDate = req.query.date;
        if (!selectedDate) {
            const today = new Date();
            selectedDate =
                today.getFullYear() + "-" +
                String(today.getMonth() + 1).padStart(2, "0") + "-" +
                String(today.getDate()).padStart(2, "0");
        }

        // Optional: only return rows captured after this HH:MM:SS
        // (used by the dashboard's auto-refresh delta fetch).
        const afterTime = req.query.after || null;

        console.log("Selected Date:", selectedDate, "After:", afterTime);

        // FIX: CAPTURE_DATE in this table is stored as Oracle server
        // wall-clock time (Pakistan local time), NOT UTC. The previous
        // version added +5h on top of that in JS (PKT_OFFSET_MS), which
        // double-shifted every row and pushed it onto the wrong calendar
        // day -- that's what made rows silently disappear from the
        // dashboard even though /api/all showed them fine.
        // We now match the date directly in SQL and do zero re-shifting
        // in JS. If it turns out CAPTURE_DATE really is UTC on your
        // server, tell me and I'll put a *single* correct shift back in.
        let query = `
             SELECT
                LICENSE_PLATE,
                LICENSE_PLATE_ANPR,
                TO_CHAR(CAPTURE_DATE,'YYYY-MM-DD') AS CAPTURE_DATE,
                CAPTURE_TIME,
                DIRECTION,
                ACCURACY,
                VEHICLE_TYPE,
                COLOR,
                ENTERED_BY,
                STATUS
             FROM arl_anpr_trans_log
             WHERE TRUNC(CAPTURE_DATE) = TO_DATE(:1, 'YYYY-MM-DD')`;

        const binds = [selectedDate];

        if (afterTime) {
            query += ` AND CAPTURE_TIME > :2`;
            binds.push(afterTime);
        }

        query += ` ORDER BY CAPTURE_DATE DESC, CAPTURE_TIME DESC`;

        const result = await connection.execute(query, binds);

        const rows = result.rows;
        rows.forEach(r => { r.LOCAL_DATE = r.CAPTURE_DATE; });

        console.log("Rows for", selectedDate, ":", rows.length);

        // Show distinct ENTERED_BY so we can verify IN/OUT mapping
        const distinctEB = [...new Set(rows.map(r => r.ENTERED_BY))];
        console.log("Distinct ENTERED_BY:", distinctEB);

        // NOTE: DIRECTION column has 'forward'/'reverse' — NOT IN/OUT.
        // Use ENTERED_BY for direction: 'ANPR IN', 'USER IN' → IN
        //                                'ANPR OUT', 'USER OUT' → OUT
        let totalEntries = 0;
        let totalExits   = 0;


        const plateTracker = {};

        const mapped = rows.map(r => {
            const eb  = (r.ENTERED_BY || "").trim().toUpperCase();
            const dir = eb.includes("OUT") ? "OUT" : "IN";

            if (dir === "OUT") totalExits++;
            else               totalEntries++;

            // Track per plate for this date only
            const plate = r.LICENSE_PLATE || "UNKNOWN";
            if (!plateTracker[plate]) plateTracker[plate] = { in: 0, out: 0 };
            if (dir === "OUT") plateTracker[plate].out++;
            else               plateTracker[plate].in++;

            return {
                LICENSE_PLATE:      r.LICENSE_PLATE,
                CAPTURE_DATE:       r.LOCAL_DATE,
                CAPTURE_TIME:       r.CAPTURE_TIME,
                VEHICLE_TYPE:       r.VEHICLE_TYPE,
                ENTERED_BY:         r.ENTERED_BY,
                DIRECTION_COMPUTED: dir,
                COLOR:              r.COLOR,
                ACCURACY:           r.ACCURACY,
                STATUS:             r.STATUS
            };
        });


        const currentlyInside = Object.values(plateTracker)
            .filter(p => p.in > p.out)
            .length;

        console.log(`Entries: ${totalEntries}, Exits: ${totalExits}, Inside: ${currentlyInside}`);

        // Build vehicle type breakdown
        const vtCounts = {};
        rows.forEach(r => {
            const t = r.VEHICLE_TYPE || "Unknown";
            vtCounts[t] = (vtCounts[t] || 0) + 1;
        });

        res.json({
            date:            selectedDate,
            totalEntries,
            totalExits,
            currentlyInside,
            vehicleTypes:    Object.entries(vtCounts).map(([VEHICLE_TYPE, TOTAL]) => ({ VEHICLE_TYPE, TOTAL })),
            latestVehicles:  mapped
        });

    } catch (err) {
        console.error("Error:", err);
        res.status(500).json({ error: err.message });
    } finally {
        if (connection) {
            try { await connection.close(); } catch(e) {}
        }
    }

});


// DEBUG ROUTE — open in browser to inspect real data
// http://localhost:4000/api/debug
app.get("/api/debug", async (req, res) => {

    let connection;

    try {

        connection = await getConnection();

        // 1. Distinct ENTERED_BY values with counts
        const enteredBy = await connection.execute(
            `SELECT ENTERED_BY, COUNT(*) AS TOTAL
             FROM arl_anpr_trans_log
             GROUP BY ENTERED_BY
             ORDER BY TOTAL DESC`
        );

        // 2. Distinct DIRECTION values with counts
        const direction = await connection.execute(
            `SELECT DIRECTION, COUNT(*) AS TOTAL
             FROM arl_anpr_trans_log
             GROUP BY DIRECTION
             ORDER BY TOTAL DESC`
        );

        // 3. Distinct STATUS values with counts
        const status = await connection.execute(
            `SELECT STATUS, COUNT(*) AS TOTAL
             FROM arl_anpr_trans_log
             GROUP BY STATUS
             ORDER BY TOTAL DESC`
        );

        // 4. Date range in the table
        const dateRange = await connection.execute(
            `SELECT
                TO_CHAR(MIN(CAPTURE_DATE),'YYYY-MM-DD') AS EARLIEST,
                TO_CHAR(MAX(CAPTURE_DATE),'YYYY-MM-DD') AS LATEST,
                COUNT(DISTINCT TRUNC(CAPTURE_DATE)) AS TOTAL_DAYS,
                COUNT(*) AS TOTAL_ROWS
             FROM arl_anpr_trans_log`
        );

        // 5. Sample EXIT rows (any row where ENTERED_BY contains OUT)
        const exitSamples = await connection.execute(
            `SELECT
                LICENSE_PLATE,
                ENTERED_BY,
                DIRECTION,
                TO_CHAR(CAPTURE_DATE,'YYYY-MM-DD') AS CAP_DATE,
                CAPTURE_TIME,
                STATUS
             FROM arl_anpr_trans_log
             WHERE UPPER(ENTERED_BY) LIKE '%OUT%'
             FETCH FIRST 10 ROWS ONLY`
        );

        // 6. Rows per date (top 10 busiest days)
        const perDay = await connection.execute(
            `SELECT
                TO_CHAR(CAPTURE_DATE,'YYYY-MM-DD') AS CAP_DATE,
                COUNT(*) AS TOTAL,
                SUM(CASE WHEN UPPER(ENTERED_BY) LIKE '%OUT%' THEN 1 ELSE 0 END) AS EXITS,
                SUM(CASE WHEN UPPER(ENTERED_BY) NOT LIKE '%OUT%' THEN 1 ELSE 0 END) AS ENTRIES
             FROM arl_anpr_trans_log
             GROUP BY TO_CHAR(CAPTURE_DATE,'YYYY-MM-DD')
             ORDER BY COUNT(*) DESC
             FETCH FIRST 10 ROWS ONLY`
        );

        res.json({
            summary:          dateRange.rows[0],
            enteredByValues:  enteredBy.rows,
            directionValues:  direction.rows,
            statusValues:     status.rows,
            exitSamples:      exitSamples.rows,
            busiestDays:      perDay.rows
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    } finally {
        if (connection) try { await connection.close(); } catch(e) {}
    }

});
// SHOW COMPLETE TABLE AS JSON
// http://localhost:4000/api/all
app.get("/api/all", async (req, res) => {

    let connection;

    try {

        connection = await getConnection();

        const result = await connection.execute(`
            SELECT
                LICENSE_PLATE,
                LICENSE_PLATE_ANPR,
                TO_CHAR(CAPTURE_DATE,'YYYY-MM-DD HH24:MI:SS') AS CAPTURE_DATE,
                CAPTURE_TIME,
                DIRECTION,
                ACCURACY,
                VEHICLE_TYPE,
                COLOR,
                ENTERED_BY,
                STATUS
            FROM arl_anpr_trans_log
            ORDER BY CAPTURE_DATE DESC
        `);

        console.log("TOTAL ROWS:", result.rows.length);

        res.json({
            success: true,
            totalRows: result.rows.length,
            rows: result.rows
        });

    } catch(err) {

        console.error(err);

        res.status(500).json({
            success: false,
            error: err.message
        });

    } finally {

        if(connection){
            try{
                await connection.close();
            }catch(e){}
        }

    }

});
app.listen(4000, () => console.log("Server running on port 4000"));