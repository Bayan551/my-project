document.addEventListener("DOMContentLoaded", () => {
    fetch("navbar.html")
        .then(res => res.text())
        .then(data => {
            const placeholder = document.getElementById("navbar-placeholder");
            placeholder.innerHTML = data;

            const currentPage = window.location.pathname.split("/").pop();
            placeholder.querySelectorAll("a").forEach(link => {
                if (link.getAttribute("href") === currentPage) {
                    link.classList.add("active");
                }
            });
        })
        .catch(err => {
            console.error("Failed to load navbar:", err);
        });
});
