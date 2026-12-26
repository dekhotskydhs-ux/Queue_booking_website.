// =====================================
// CHRISTMAS QUEUE - ONLINE BOOKING
// =====================================

// 1. ตั้งค่า Supabase
const SUPABASE_URL = "ใส่_PROJECT_URL";
const SUPABASE_ANON_KEY = "ใส่_ANON_PUBLIC_KEY";

const db = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// 2. เลือก Elements
const bookingForm = document.getElementById("bookingForm");
const queueList = document.getElementById("queueList");

const nameInput = document.getElementById("name");
const serviceInput = document.getElementById("service");
const dateInput = document.getElementById("date");
const timeInput = document.getElementById("time");

// 3. ตั้งค่าวันที่ขั้นต่ำเป็นวันนี้
const today = new Date();
const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

dateInput.min = localToday;

// 4. แสดงข้อความ
function showMessage(message) {
    alert(message);
}

// 5. ตรวจสอบการตั้งค่า
function checkConfig() {
    return (
        SUPABASE_URL.startsWith("https://") &&
        SUPABASE_ANON_KEY.length > 20 &&
        !SUPABASE_URL.includes("ใส่_") &&
        !SUPABASE_ANON_KEY.includes("ใส่_")
    );
}

// 6. ส่งข้อมูลการจอง
bookingForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!checkConfig()) {
        showMessage("กรุณาตั้งค่า Supabase URL และ Anon Key ก่อน");
        return;
    }

    const name = nameInput.value.trim();
    const service = serviceInput.value;
    const date = dateInput.value;
    const time = timeInput.value;

    if (!name || !service || !date || !time) {
        showMessage("กรุณากรอกข้อมูลให้ครบ");
        return;
    }

    if (date < localToday) {
        showMessage("ไม่สามารถจองวันที่ผ่านมาแล้วได้");
        return;
    }

    const submitButton = bookingForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "กำลังบันทึก...";

    try {
        const { data, error } = await db
            .from("bookings")
            .insert([{
                name: name,
                service: service,
                booking_date: date,
                booking_time: time,
                status: "รอยืนยัน"
            }])
            .select();

        if (error) {
            if (error.code === "23505") {
                showMessage("เวลานี้มีคนจองแล้ว กรุณาเลือกเวลาอื่น");
            } else {
                console.error(error);
                showMessage("ไม่สามารถจองคิวได้ กรุณาลองใหม่");
            }
            return;
        }

        showMessage(
            "จองคิวสำเร็จ!\nหมายเลขคิว: " + data[0].id
        );

        bookingForm.reset();
        dateInput.min = localToday;

        await loadBookings();

    } catch (error) {
        console.error(error);
        showMessage("เกิดข้อผิดพลาดในการเชื่อมต่อ");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "ยืนยันการจอง";
    }
});

// 7. โหลดรายการคิว
async function loadBookings() {
    if (!checkConfig()) {
        queueList.textContent = "กรุณาตั้งค่า Supabase ก่อน";
        return;
    }

    queueList.textContent = "กำลังโหลดข้อมูล...";

    try {
        const { data, error } = await db
            .from("bookings")
            .select("id,name,service,booking_date,booking_time,status")
            .order("booking_date", { ascending: true })
            .order("booking_time", { ascending: true });

        if (error) throw error;

        queueList.replaceChildren();

        if (!data || data.length === 0) {
            queueList.textContent = "ยังไม่มีรายการจองคิว";
            return;
        }

        data.forEach(booking => {
            const card = document.createElement("div");
            card.className = "queue-item";

            const title = document.createElement("h3");
            title.textContent = "คิว #" + booking.id;

            const name = document.createElement("p");
            name.textContent = "ชื่อ: " + booking.name;

            const service = document.createElement("p");
            service.textContent = "บริการ: " + booking.service;

            const date = document.createElement("p");
            date.textContent = "วันที่: " + booking.booking_date;

            const time = document.createElement("p");
            time.textContent = "เวลา: " + booking.booking_time;

            const status = document.createElement("span");
            status.className = "status";
            status.textContent = booking.status;

            card.append(
                title,
                name,
                service,
                date,
                time,
                status
            );

            queueList.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        queueList.textContent =
            "โหลดข้อมูลไม่สำเร็จ กรุณาตรวจสอบฐานข้อมูล";
    }
}

// 8. โหลดข้อมูลเมื่อเปิดเว็บไซต์
loadBookings();

// 9. อัปเดตข้อมูลทุก 15 วินาที
setInterval(loadBookings, 15000);
