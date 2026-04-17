import 'dotenv/config';
import express from 'express';
import axios from 'axios';
import fs from "fs";
import http from "http";
import https from "https";
import path from 'path';

const app = express();
const PORT = 3007;
console.log(`Starting server on port ${PORT}...`);
console.log(`NODE_ENV: ${process.env.NODE_ENV || 'development'}`);
console.log(`API_BASE_URL: ${process.env.API_BASE_URL || 'Not set'}`);

// Base URLs
const API_BASE_URL = process.env.API_BASE_URL || 'https://api.edjobster.com';
const BASE_URL = 'https://jobs.edjobster.com';
const DEFAULT_IMAGE = `https://api.edjobster.com/media/edjobster09.png`;

// Helper function to generate social sharing data
function getSocialSharingData(req, title, description, keywords, customImage = null) {
  const protocol = req.protocol || 'https';
  const host = req.get('host') || 'jobs.edjobster.com';
  const fullUrl = `${protocol}://${host}${req.originalUrl}`;

  // Use optimized image for social sharing (smaller file size)
  const imageUrl = customImage || DEFAULT_IMAGE;

  return {
    title: title,
    description: description,
    keywords: keywords,
    url: fullUrl,
    image: imageUrl,
    timestamp: new Date().toISOString()
  };
}

// Redirect www to non-www
app.use((req, res, next) => {
  if (req.headers.host.startsWith('www.')) {
    const newHost = req.headers.host.slice(4);
    return res.redirect(301, `${req.protocol}://${newHost}${req.originalUrl}`);
  }
  next();
});

function renderPage(req, meta = {}) {
  // let html = fs.readFileSync("./dist/index.html", "utf8");
  let html = fs.readFileSync(indexPath, "utf8");

  const fullUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;

  const metaData = {
    title: meta.title || "Edjobster - Find Jobs",
    description: meta.description || "Find latest jobs on Edjobster",
    keywords: meta.keywords || "jobs, careers, employment",
    image: meta.image || DEFAULT_IMAGE,
    url: meta.url || fullUrl,
    ogType: meta.ogType || "website",
    twitterCard: meta.twitterCard || "summary_large_image",
    timestamp: meta.timestamp || new Date().toISOString(),
    siteName: meta.siteName || "Edjobster",
    twitterSite: meta.twitterSite || "@edjobster",
    twitterCreator: meta.twitterCreator || "@edjobster",
  };

  return html
    .replaceAll("__META_TITLE__", metaData.title)
    .replaceAll("__META_DESCRIPTION__", metaData.description)
    .replaceAll("__META_KEYWORDS__", metaData.keywords)
    .replaceAll("__META_IMAGE__", metaData.image)
    .replaceAll("__META_URL__", metaData.url)
    .replaceAll("__META_OG_TYPE__", metaData.ogType)
    .replaceAll("__META_TWITTER_CARD__", metaData.twitterCard)
    .replaceAll("__META_TIMESTAMP__", metaData.timestamp)
    .replaceAll("__META_SITE_NAME__", metaData.siteName)
    .replaceAll("__META_TWITTER_SITE__", metaData.twitterSite)
    .replaceAll("__META_TWITTER_CREATOR__", metaData.twitterCreator);
}

// const frontendDistPath = path.join(process.cwd(), "../Edjobster_career_site/dist");
// const indexPath = path.join(frontendDistPath, "index.html");
const frontendDistPath = path.join(process.cwd(), "dist");
const indexPath = path.join(frontendDistPath, "index.html");

// Serve static files (JS, CSS, assets)
// app.use(express.static(path.join(process.cwd(), 'dist')));

// SPA fallback (important)
// app.get("", (req, res) => {
//   res.send(renderPage(req));
// });
app.get("/", (req, res) => {
  const meta = {
    title: "Edjobster - Find Your Dream Job Today | Latest Job Openings",
    description: "Discover thousands of job opportunities across various industries. Find your perfect job match with Edjobster - India's leading job search platform. Apply now!",
    keywords: "jobs, careers, employment, job search, find jobs, latest jobs, job openings, job vacancies, job opportunities, job portal, job site, job search engine, job listings, job search India, career opportunities",
    image: DEFAULT_IMAGE,
    ogType: "website",
    twitterCard: "summary_large_image",
    siteName: "Edjobster",
    twitterSite: "@edjobster",
    twitterCreator: "@edjobster"
  };
  res.send(renderPage(req, meta));
});

// app.get("/", (req, res) => {
//   return res.send(
//     renderPage(req, {
//       title: "Edjobster – AI Powered Job Portal | Find Jobs Across India",
//       description:
//         "Find the latest jobs across India with Edjobster. Browse thousands of verified job openings, apply instantly, and connect with top companies. Your dream career starts here.",
//       keywords:
//         "jobs in India, job portal India, latest jobs, IT jobs, government jobs, private jobs, job search platform, Edjobster careers",
//       image: DEFAULT_IMAGE,
//       ogType: "website",
//       twitterCard: "summary_large_image",
//       siteName: "Edjobster - Job Portal",
//       twitterSite: "@edjobster",
//       twitterCreator: "@edjobster",
//     })
//   );
// });
app.use(express.static(frontendDistPath));

app.get("/jobs", async function (req, res) {

  const title = "Latest Jobs – Browse Verified Job Openings | Edjobster";

  const description =
    "Browse thousands of verified job openings across IT, finance, healthcare, engineering and more. Apply online and get hired faster with Edjobster.";

  const keywords =
    "latest jobs in India, job vacancies, IT jobs, private jobs, government jobs, job search India, apply jobs online, Edjobster";

  const fullUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
  let htmlContent = fs.readFileSync(indexPath, "utf8");

  htmlContent = htmlContent
    .replaceAll("__META_TITLE__", title)
    .replaceAll("__META_DESCRIPTION__", description)
    .replaceAll("__META_KEYWORDS__", keywords)
    .replaceAll("__META_URL__", fullUrl)
    .replaceAll("__META_IMAGE__", DEFAULT_IMAGE)
    .replaceAll("__META_OG_TYPE__", "website")
    .replaceAll("__META_TWITTER_CARD__", "summary_large_image");

  res.send(htmlContent);
});


// app.get("/jobs/:id", async function (req, res) {
//   const id = decodeURIComponent(req.params.id);
//   const socialData = getSocialSharingData(
//     req, 
//     `${id} Jobs - Apply Now on Edjobster`, 
//     `Find ${id} job opportunities across India. Apply to top companies hiring for ${id} positions. Start your career journey with Edjobster.`,
//     `${id}, jobs, careers, employment, job search, India jobs, Edjobster`
//   );

//   let htmlContent = fs.readFileSync("./dist/index.html", "utf8");
//   htmlContent = htmlContent.replaceAll("__META_TITLE__", socialData.title);
//   htmlContent = htmlContent.replaceAll("__META_DESCRIPTION__", socialData.description);
//   htmlContent = htmlContent.replaceAll("__META_KEYWORDS__", socialData.keywords);
//   htmlContent = htmlContent.replaceAll("__META_URL__", socialData.url);
//   htmlContent = htmlContent.replaceAll("__META_IMAGE__", socialData.image);
//   htmlContent = htmlContent.replaceAll("__META_TIMESTAMP__", socialData.timestamp);
//   res.send(htmlContent);
// });

function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]*>?/gm, '');
}

// function renderPage(req, meta) {
//   let html = fs.readFileSync("./dist/index.html", "utf8");

//   const fullUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;

//   const metaData = {
//     title: meta.title || "Edjobster - Find Jobs",
//     description: meta.description || "Find latest jobs on Edjobster",
//     keywords: meta.keywords || "jobs, careers, employment",
//     image: meta.image || DEFAULT_IMAGE,
//     url: fullUrl,
//     ogType: meta.ogType || "website",
//     twitterCard: meta.twitterCard || "summary_large_image",
//   };

//   return html
//     .replaceAll("__META_TITLE__", metaData.title)
//     .replaceAll("__META_DESCRIPTION__", metaData.description)
//     .replaceAll("__META_KEYWORDS__", metaData.keywords)
//     .replaceAll("__META_IMAGE__", metaData.image)
//     .replaceAll("__META_URL__", metaData.url)
//     .replaceAll("__META_OG_TYPE__", metaData.ogType)
//     .replaceAll("__META_TWITTER_CARD__", metaData.twitterCard);
// }


app.get("/jobs/:id", async (req, res) => {
  const jobId = req.params.id?.trim();

  // Validate jobId
  if (!jobId || !/^\d+$/.test(jobId)) {
    console.error('Invalid job ID format:', jobId);
    return res.status(400).send(renderPage(req, {
      title: "Invalid Job ID | Edjobster",
      description: "The provided job ID is invalid. Please check the URL and try again.",
      keywords: "job search, careers, Edjobster",
      ogType: 'website',
      twitterCard: 'summary_large_image'
    }));
  }
  console.log(API_BASE_URL);
  try {
    const response = await axios.get(
      `${API_BASE_URL}jobs/job-details-career/${jobId}/`,
      {
        timeout: 5000, // 5 second timeout
        headers: { 'Accept': 'application/json' }
      }
    );

    if (!response.data?.data) {
      throw new Error('Invalid job data received from API');
    }
    const job = response.data.data;
    const createJob = job.dynamic_job_data?.["Create Job"] || {};
    const address = job.dynamic_job_data?.["Address Information"] || {};
    const descriptionData = job.dynamic_job_data?.["Description Information"]?.description || {};

    const title = createJob.title || "Job Opportunity";
    const company = job.company_name || "Edjobster";
    const city = address.city?.name || "";
    const state = address.state?.name || "";
    const country = address.country?.name || "";
    const location = `${city}, ${state}, ${country}`.replace(/(^,)|(,$)/g, '');

    const salary = createJob.salary_min && createJob.salary_max
      ? `${createJob.salary_min} - ${createJob.salary_max} ${createJob.currency || ""}`
      : "Best in Industry";

    const exp = createJob.exp_min && createJob.exp_max
      ? `${createJob.exp_min}-${createJob.exp_max} Years Experience`
      : "";

    const rawDescription = descriptionData.job_description || "";
    const cleanDescription = stripHtml(rawDescription).slice(0, 160);
    const pageTitle = `${title} at ${company} | Apply Now`;
    const pageDescription = `${cleanDescription}. ${location}. Salary: ${salary}. ${exp}`.trim();
    const pageKeywords = `${title}, ${company}, ${location}, jobs, Edjobster`.toLowerCase();
    const pageImage = job.company_logo?.replace("127.0.0.1:8000", "api.edjobster.com") || DEFAULT_IMAGE;
    console.log(pageImage);
    
    const meta = {
      title: pageTitle,
      description: pageDescription,
      dynamicTitle: pageTitle,
      dynamicDescription: pageDescription,
      keywords: pageKeywords,
      image: pageImage,
      ogType: 'article', // Changed from 'website' to 'article' for job postings
      twitterCard: 'summary_large_image',
      url: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
      siteName: 'Edjobster - Job Portal',
      twitterSite: '@edjobster',
      twitterCreator: '@edjobster',
      jobData: JSON.stringify({
        id: jobId,
        title,
        company,
        location,
        salary,
        experience: exp,
        description: cleanDescription,
        postedDate: job.created_at || new Date().toISOString(),
        applyUrl: `${req.protocol}://${req.get('host')}/jobs/${jobId}/apply`
      })
    };

    res.send(renderPage(req, meta));

  } catch (error) {
    console.error("Job Meta Error:", error.message);

    const statusCode = error.response?.status || 500;
    const is404 = statusCode === 404;
    const errorTitle = is404 ? "Job Not Found | Edjobster" : "Error | Edjobster";
    const errorMessage = is404
      ? 'The requested job was not found.'
      : 'An error occurred while fetching the job details.';

    const meta = {
      title: errorTitle,
      description: errorMessage,
      dynamicTitle: errorTitle,
      dynamicDescription: errorMessage,
      keywords: "jobs, careers, Edjobster, error",
      image: DEFAULT_IMAGE,
      ogType: 'website',
      twitterCard: 'summary_large_image',
      isError: true,
      error: {
        status: statusCode,
        message: errorMessage,
        timestamp: new Date().toISOString()
      }
    };

    res.status(statusCode).send(renderPage(req, meta));
  }
});


app.get("/jobs/:id/:webform_id/apply", async function (req, res) {
  const jobId = req.params.id?.trim();

  // Validate jobId
  if (!jobId || !/^\d+$/.test(jobId)) {
    console.error('Invalid job ID format:', jobId);
    return res.status(400).send(renderPage(req, {
      title: "Invalid Job ID | Edjobster",
      description: "The provided job ID is invalid. Please check the URL and try again.",
      keywords: "job search, careers, Edjobster",
      ogType: 'website',
      twitterCard: 'summary_large_image'
    }));
  }

  try {
    const response = await axios.get(
      `${API_BASE_URL}jobs/job-details-career/${jobId}/`,
      {
        timeout: 5000, // 5 second timeout
        headers: { 'Accept': 'application/json' }
      }
    );

    if (!response.data?.data) {
      throw new Error('Invalid job data received from API');
    }

    const job = response.data.data;
    const createJob = job.dynamic_job_data?.["Create Job"] || {};
    const address = job.dynamic_job_data?.["Address Information"] || {};
    const descriptionData = job.dynamic_job_data?.["Description Information"]?.description || {};

    const title = createJob.title || "Job Opportunity";
    const company = job.company_name || "Edjobster";
    const city = address.city?.name || "";
    const state = address.state?.name || "";
    const country = address.country?.name || "";
    const location = `${city}, ${state}, ${country}`.replace(/(^,)|(,$)/g, '');

    const salary = createJob.salary_min && createJob.salary_max
      ? `${createJob.salary_min} - ${createJob.salary_max} ${createJob.currency || ""}`
      : "Best in Industry";

    const exp = createJob.exp_min && createJob.exp_max
      ? `${createJob.exp_min}-${createJob.exp_max} Years Experience`
      : "";

    const rawDescription = descriptionData.job_description || "";
    const cleanDescription = stripHtml(rawDescription).slice(0, 160);
    const pageTitle = `${title} at ${company} | Apply Now`;
    const pageDescription = `${cleanDescription}. ${location}. Salary: ${salary}. ${exp}`.trim();
    const pageKeywords = `${title}, ${company}, ${location}, jobs, Edjobster`.toLowerCase();
    const pageImage = job.company_logo?.replace("127.0.0.1:8000", "api.edjobster.com") || DEFAULT_IMAGE;

    const meta = {
      title: pageTitle,
      description: pageDescription,
      dynamicTitle: pageTitle,
      dynamicDescription: pageDescription,
      keywords: pageKeywords,
      image: pageImage,
      ogType: 'article', // Changed from 'website' to 'article' for job postings
      twitterCard: 'summary_large_image',
      url: `${req.protocol}://${req.get('host')}${req.originalUrl}`,
      siteName: 'Edjobster - Job Portal',
      twitterSite: '@edjobster',
      twitterCreator: '@edjobster',
      jobData: JSON.stringify({
        id: jobId,
        title,
        company,
        location,
        salary,
        experience: exp,
        description: cleanDescription,
        postedDate: job.created_at || new Date().toISOString(),
        applyUrl: `${req.protocol}://${req.get('host')}/jobs/${jobId}/apply`
      })
    };

    res.send(renderPage(req, meta));

  } catch (error) {
    console.error("Job Meta Error:", error.message);

    const statusCode = error.response?.status || 500;
    const is404 = statusCode === 404;
    const errorTitle = is404 ? "Job Not Found | Edjobster" : "Error | Edjobster";
    const errorMessage = is404
      ? 'The requested job was not found.'
      : 'An error occurred while fetching the job details.';

    const meta = {
      title: errorTitle,
      description: errorMessage,
      dynamicTitle: errorTitle,
      dynamicDescription: errorMessage,
      keywords: "jobs, careers, Edjobster, error",
      image: DEFAULT_IMAGE,
      ogType: 'website',
      twitterCard: 'summary_large_image',
      isError: true,
      error: {
        status: statusCode,
        message: errorMessage,
        timestamp: new Date().toISOString()
      }
    };

    res.status(statusCode).send(renderPage(req, meta));
  }
});


app.get("/companies", (req, res) => {
  res.send(renderPage(req, {
    title: "Top Hiring Companies | Edjobster",
    description: "Explore top companies hiring across India.",
    keywords: "companies, hiring companies, employers, Edjobster"
  }));
});


app.get("/company/:id", async function (req, res) {
  const companyId = req.params.id?.trim();

  if (!companyId) {
    return res.status(400).send("Invalid Company ID");
  }

  try {
    const response = await axios.get(
      `${API_BASE_URL}account/get-all-companycarrer/?id=${companyId}`,
      { timeout: 5000 }
    );

    if (!response.data?.company) {
      throw new Error("Company not found");
    }

    const company = response.data.company;

    const companyName = company.name || "Company";
    const city = company.city_name || "";
    const state = company.state_name || "";
    const country = company.country_name || "";
    const location = [city, state, country].filter(Boolean).join(", ");

    const jobsCount = company.jobs_count || 0;

    const title = `${companyName}`;

    const description =
      `${companyName} is hiring in ${location}. Explore ${jobsCount} open job positions, company details, and apply online through Edjobster.`;

    const keywords =
      `${companyName} jobs, ${companyName} careers, jobs in ${location}, hiring in ${city}, Edjobster`;

    const image =
      company.logo?.replace("http://", "https://") || DEFAULT_IMAGE;

    const htmlContent = renderPage(req, {
      title,
      description,
      keywords,
      image,
      ogType: "website",
      twitterCard: "summary_large_image",
    });

    res.send(htmlContent);

  } catch (error) {
    console.error("Company Meta Error:", error.message);

    const htmlContent = renderPage(req, {
      title: "Company Not Found | Edjobster",
      description: "The requested company profile could not be found.",
      keywords: "companies, jobs, Edjobster",
      ogType: "website",
    });

    res.status(404).send(htmlContent);
  }
});


app.get("/about", (req, res) => {
  res.send(renderPage(req, {
    title: "About Us - Learn More About Edjobster",
    description: "Discover top companies and employers hiring on Edjobster.",
    keywords: "about Edjobster, job portal India, careers",
    ogType: "website"
  }));
});

app.get("/contact", (req, res) => {
  res.send(renderPage(req, {
    title: "Contact Us - Get in Touch with Edjobster",
    description: "Reach out to the Edjobster team for support and queries.",
    keywords: "contact Edjobster, support, help"
  }));
});


app.get("/auth", async function (req, res) {

  const title = "Create Free Account – Register & Apply for Jobs | Edjobster";

  const description =
    "Register for a free Edjobster account and start applying to verified job openings across India. Create your profile and get hired faster.";

  const keywords =
    "register job portal, sign up for jobs, create job seeker account, apply jobs online, Edjobster registration";

  const htmlContent = renderPage(req, {
    title,
    description,
    keywords,
    ogType: "website",
    twitterCard: "summary_large_image"
  });

  res.send(htmlContent);
});

app.get("/reset-password", async function (req, res) {

  const title = "Reset Your Password | Secure Account Recovery – Edjobster";

  const description =
    "Reset your Edjobster account password securely. Enter your registered email to recover access and continue applying for jobs.";

  const keywords =
    "reset password, forgot password, account recovery, Edjobster login help";

  const htmlContent = renderPage(req, {
    title,
    description,
    keywords,
    ogType: "website",
    twitterCard: "summary_large_image"
  });

  // Add noindex for security pages
  res.set("X-Robots-Tag", "noindex, nofollow");

  res.send(htmlContent);
});

app.get("/dashboard", async function (req, res) {

  const title = "Candidate Dashboard | Manage Applications – Edjobster";

  const description =
    "Access your Edjobster dashboard to manage job applications, update your profile, track interviews, and monitor your job search progress.";

  const keywords =
    "candidate dashboard, manage job applications, track interviews, Edjobster account";

  const htmlContent = renderPage(req, {
    title,
    description,
    keywords,
    ogType: "website",
    twitterCard: "summary_large_image"
  });

  // Prevent indexing of private pages
  res.set("X-Robots-Tag", "noindex, nofollow");

  res.send(htmlContent);
});

app.get("/saved-jobs", async function (req, res) {

  const title = "Saved Jobs | View & Manage Your Bookmarked Jobs – Edjobster";

  const description =
    "Access your saved jobs on Edjobster. Review bookmarked opportunities, apply instantly, and track your favorite job listings in one place.";

  const keywords =
    "saved jobs, bookmarked jobs, job shortlist, Edjobster account, manage saved jobs";

  const htmlContent = renderPage(req, {
    title,
    description,
    keywords,
    ogType: "website",
    twitterCard: "summary_large_image"
  });

  // Prevent indexing of private pages
  res.set("X-Robots-Tag", "noindex, nofollow");

  res.send(htmlContent);
});

app.get("/applications", async function (req, res) {

  const title = "My Job Applications | Track Application Status – Edjobster";

  const description =
    "View and track all your job applications on Edjobster. Monitor application status, interview updates, and manage your job search progress.";

  const keywords =
    "my job applications, track job applications, application status, Edjobster candidate dashboard";

  const htmlContent = renderPage(req, {
    title,
    description,
    keywords,
    ogType: "website",
    twitterCard: "summary_large_image"
  });

  // Prevent indexing of private pages
  res.set("X-Robots-Tag", "noindex, nofollow");

  res.send(htmlContent);
});

app.get("/profile", async function (req, res) {

  const title = "My Profile | Update Resume & Personal Details – Edjobster";

  const description =
    "Manage your Edjobster profile, update your resume, edit personal details, and improve your visibility to top employers across India.";

  const keywords =
    "edit profile, update resume, candidate profile, Edjobster account settings";

  const htmlContent = renderPage(req, {
    title,
    description,
    keywords,
    ogType: "website",
    twitterCard: "summary_large_image"
  });

  // Prevent indexing of private user pages
  res.set("X-Robots-Tag", "noindex, nofollow");

  res.send(htmlContent);
});

app.get("/interviews", async function (req, res) {

  const title = "My Interviews | Track Interview Schedule & Updates – Edjobster";

  const description =
    "View and manage your scheduled interviews on Edjobster. Track interview dates, employer updates, and stay organized throughout your hiring process.";

  const keywords =
    "interview schedule, track interviews, job interview updates, Edjobster candidate dashboard";

  const htmlContent = renderPage(req, {
    title,
    description,
    keywords,
    ogType: "website",
    twitterCard: "summary_large_image"
  });

  // Prevent indexing of private pages
  res.set("X-Robots-Tag", "noindex, nofollow");

  res.send(htmlContent);
});


// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK", timestamp: new Date().toISOString() });
});

// Serve static files from both build and dist directories
app.use(express.static(path.join(process.cwd(), 'dist')));
// app.use('/assets', express.static(path.join(__dirname, 'dist', 'assets')));
// app.use(express.static(path.join(__dirname, 'dist')));

var options = {};
var server = "";

if (process.env.NODE_ENV == "local") {
  console.log("Local Environment");
  options = {};
  server = http.createServer(options, app);
}
else {
  console.log("Production Environment");
  const certPath = process.env.CERT_FILE;
  const keyPath = process.env.KEY_FILE;
  const hasCert = certPath && fs.existsSync(certPath);
  const hasKey = keyPath && fs.existsSync(keyPath);

  if (hasCert && hasKey) {
    try {
      options = {
        cert: fs.readFileSync(certPath),
        key: fs.readFileSync(keyPath),
      };
      server = https.createServer(options, app);
      console.log("HTTPS enabled with provided certificates.");
    } catch (err) {
      console.warn("Failed to load SSL certificates. Falling back to HTTP:", err.message);
      server = http.createServer({}, app);
    }
  } else {
    console.warn("SSL certificates not found or paths not set. Using HTTP. Set CERT_FILE and KEY_FILE to enable HTTPS.");
    server = http.createServer({}, app);
  }
}

server.listen(PORT, () => {
  console.log(`Express app running on port ${PORT}.`);
});