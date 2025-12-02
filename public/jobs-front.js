document.addEventListener('DOMContentLoaded', () => {
    const jobList = document.getElementById('job-list');
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');

    // Function to fetch jobs from the backend API
    async function fetchJobs(query = 'developer') {
        // 1. Show a loading state to the user
        jobList.innerHTML = '<p class="loading-text">Loading jobs...</p>';
        let requestUrl = 'https://skillbridge-omega.vercel.app/api/jobs'; // For logging

        try {
            // 2. Construct the URL with the search query.
            // Note: The endpoint is changed to /api/jobs, which is more conventional.
            // Adjust this if your server is configured differently.
            const url = new URL('/api/jobs', window.location.origin);
            url.searchParams.append('query', query);
            requestUrl = url.href;

            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Network response was not ok (status: ${response.status})`);
            }

            // 3. The API returns an object with a 'data' property which holds the jobs array.
            const result = await response.json();

            // Check if the API call was successful and data exists
            if (result.status === 'OK' && result.data) {
                displayJobs(result.data);
            } else {
                // Handle cases where the API returns an error or no data
                throw new Error(result.message || 'No jobs found or invalid data from API');
            }

        } catch (error) {
            console.error(`Failed to fetch jobs from ${requestUrl}:`, error);
            jobList.innerHTML = `<p class="error-text">Could not load jobs. Please try again later.</p>`;
        }
    }

    // Function to display jobs in the DOM
    function displayJobs(jobs) {
        jobList.innerHTML = ''; // Clear loading/previous content

        if (!jobs || jobs.length === 0) {
            jobList.innerHTML = '<p>No jobs found for your search.</p>';
            return;
        }

        jobs.forEach(job => {
            const jobItem = document.createElement('div');
            jobItem.className = 'job-item';

            // Use the correct property names from the JSearch API (e.g., job_title)
            // Safely create and append elements to prevent security issues (XSS)
            const title = document.createElement('h3');
            title.textContent = job.job_title || 'No Title';

            const company = document.createElement('p');
            company.className = 'job-company';
            company.textContent = `🏢 ${job.employer_name || 'Unknown Company'}`;

            const location = document.createElement('p');
            location.className = 'job-location';
            const locationText = `${job.job_city || ''} ${job.job_state || ''}, ${job.job_country || ''}`.replace(/ ,/g, '').trim();
            location.textContent = `📍 ${locationText || 'Remote'}`;

            const applyLink = document.createElement('a');
            applyLink.className = 'job-apply-link';
            applyLink.href = job.job_apply_link || '#';
            applyLink.textContent = 'Apply Now ➔';
            applyLink.target = '_blank'; // Open in a new tab
            applyLink.rel = 'noopener noreferrer';

            jobItem.append(title, company, location, applyLink);
            jobList.appendChild(jobItem);
        });
    }

    // Event listener for the search form
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const query = searchInput.value.trim();
            if (query) {
                fetchJobs(query);
            }
        });
    }

    // Initial fetch on page load with a default query
    fetchJobs('Software Developer');
});