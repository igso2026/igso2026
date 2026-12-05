
 // GUARDIAN MOBILE SEARCH + PRINT ADMIT CARD

searchButton.addEventListener("click", async () => {
  const phone = guardianSearch.value.trim();

  if (!phone) {
    searchMessage.textContent = "Enter guardian mobile number.";
    return;
  }

  searchMessage.textContent = "Searching...";
  studentProfiles.innerHTML = "";
  resultSection.style.display = "block";

  try {
    const snapshot = await getDocs(collection(db, "participants"));

    let found = false;

    snapshot.forEach((item) => {
      const student = item.data();

      if (student.guardianPhone === phone) {
        found = true;

        const card = document.createElement("div");
        card.className = "student-profile";

        const heading = document.createElement("h3");
        heading.textContent = student.fullName || "Unknown Student";

        const details = document.createElement("p");
        details.textContent =
          `Registration ID: ${student.registrationId || item.id}
Guardian Mobile: ${student.guardianPhone || ""}
School: ${student.school || ""}
Class: ${student.className || ""}
Status: ${student.status || ""}
Roll Number: ${student.rollNumber || "Not assigned"}`;

        card.append(heading, details);

        if (
          student.status === "confirmed" &&
          student.rollNumber
        ) {
          const printButton = document.createElement("button");

          printButton.type = "button";
          printButton.textContent = "Print Admit Card";

          printButton.addEventListener("click", () => {
            const printWindow = window.open("", "_blank");

            if (!printWindow) {
              alert("Please allow pop-ups to print the Admit Card.");
              return;
            }

            const safe = (value) => String(value || "")
              .replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")
              .replace(/"/g, "&quot;")
              .replace(/'/g, "&#039;");

            printWindow.document.write(`
              <!DOCTYPE html>
              <html>
              <head>
                <title>ASTRAVION Admit Card</title>
                <style>
                  body {
                    font-family: Arial, sans-serif;
                    background: #f1f4f9;
                    padding: 30px;
                  }

                  .admit {
                    max-width: 700px;
                    margin: 20px auto;
                    background: white;
                    border: 3px solid #142b50;
                    padding: 30px;
                    border-radius: 12px;
                  }

                  .header {
                    text-align: center;
                    border-bottom: 2px solid #d5aa48;
                    padding-bottom: 18px;
                  }

                  .header h1 {
                    color: #142b50;
                    margin-bottom: 8px;
                  }

                  .header h2 {
                    color: #b58b35;
                    font-size: 17px;
                  }

                  .roll {
                    text-align: center;
                    background: #142b50;
                    color: white;
                    padding: 15px;
                    margin: 25px 0;
                    font-size: 23px;
                    font-weight: bold;
                  }

                  .details p {
                    padding: 10px;
                    border-bottom: 1px solid #ddd;
                    font-size: 15px;
                  }

                  .footer {
                    text-align: center;
                    margin-top: 25px;
                    color: #555;
                    font-size: 12px;
                  }

                  @media print {
                    body {
                      background: white;
                      padding: 0;
                    }

                    .admit {
                      margin: 0 auto;
                      border-radius: 0;
                    }
                  }
                </style>
              </head>

              <body>
                <div class="admit">

                  <div class="header">
                    <h1>SCIQORA</h1>
                    <h2>ASTRAVION SCIENCE OLYMPIAD 2026</h2>
                    <p>OFFICIAL STUDENT ADMIT CARD</p>
                  </div>

                  <div class="roll">
                    ROLL: ${safe(student.rollNumber)}
                  </div>

                  <div class="details">
                    <p><b>Student Name:</b> ${safe(student.fullName)}</p>
                    <p><b>Registration ID:</b> ${safe(student.registrationId || item.id)}</p>
                    <p><b>School:</b> ${safe(student.school)}</p>
                    <p><b>Class:</b> ${safe(student.className)}</p>
                    <p><b>District:</b> ${safe(student.district)}</p>
                    <p><b>Guardian Name:</b> ${safe(student.guardianName)}</p>
                  </div>

                  <div class="footer">
                    <p>Explore. Learn. Discover.</p>
                    <p>Learn • Practice • Compete</p>
                    <p>This admit card is issued by SCIQORA.</p>
                  </div>

                </div>

                <script>
                  window.onload = function() {
                    window.print();
                  };
                <\/script>
              </body>
              </html>
            `);

            printWindow.document.close();
          });

          card.appendChild(printButton);
        }

        studentProfiles.appendChild(card);
      }
    });

    searchMessage.textContent = found
      ? "Student found."
      : "No student found.";

  } catch (error) {
    console.error(error);
    searchMessage.textContent = "Search failed: " + error.message;
  }
});
