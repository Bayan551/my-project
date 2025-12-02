const API_BASE = 'https://skillbridge-omega.vercel.app/api';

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
            const url = new URL(`${API_BASE}/jobs`);
            url.searchParams.append('query', query);
            requestUrl = url.href;

            const user = auth.currentUser;
            let idToken = null;
            if (user) {
                idToken = await user.getIdToken();
            }

            const response = await fetch(url, {
                headers: idToken ? { Authorization: `Bearer ${idToken}` } : {},
            });

            if (!response.ok) {
                throw new Error(`Network response was not ok (status: ${response.status})`);
            }

            const result = await response.json();

            
            if (result.status === 'OK' && result.data) {
                displayJobs(result.data);
            } else {
                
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