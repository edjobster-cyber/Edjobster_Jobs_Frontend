import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Home, Briefcase } from "lucide-react";
import CompanyHeader from "@/components/CompanyHeader";
import TabNavigation from "@/components/TabNavigation";
import OverviewTab from "@/components/tabs/OverviewTab";
import AboutTab from "@/components/tabs/AboutTab";
import ActiveJobsTab from "@/components/tabs/ActiveJobsTab";
import ReviewsTab from "@/components/tabs/ReviewsTab";
import NewsTab from "@/components/tabs/NewsTab";
import { Button } from "@/components/ui/button";
import { IframeFooter } from "@/components/IframeFooter";
import { IframeHeader } from "@/components/IframeHeader";
import api from "@/api/axios";

const CompanyDetails = () => {

  const [searchParams] = useSearchParams();
  const type = searchParams.get('type');
  const [iframeUrl, setIframeUrl] = useState<boolean>(false);

  // Scroll to top on component mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Load iframe state from localStorage on component mount and update when type changes
  useEffect(() => {
    const isIframe = type === "iframe";
    setIframeUrl(isIframe);

    // Store in localStorage
    localStorage.setItem('isIframeMode', JSON.stringify(isIframe));

    // Cleanup function to remove from localStorage when component unmounts if needed
    return () => {
      localStorage.removeItem('isIframeMode');
    };
  }, [type]);
  const [activeTab, setActiveTab] = useState("overview");
  const { id } = useParams();
  const [companyData, setCompanyData] = useState({
    name: "",
    tagline: "",
    location: "",
    companySize: "",
    industry: "",
    website: "",
    logo: "",
    banner:"",
    socialLinks: {},
    aboutText: "",
    email: "",
    phone: "",
    workingHours: "",
  } as {
    name: string;
    tagline?: string;
    location?: string;
    companySize?: string;
    industry?: string;
    website?: string;
    logo?: string;
    banner?:string;
    socialLinks: Record<string, string>;
    aboutText: string;
    email: string;
    phone: string;
    workingHours: string;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [jobs, setJobs] = useState<Array<{
    id: string;
    title: string;
    location: string;
    type: string;
    workMode: string;
    postedDate: Date;
    salaryRange?: string;
    experienceRange?: string;
  }>>([]);

  useEffect(() => {
    const fetchCompany = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        setErrorMessage("");
        const url = `/account/get-all-companycarrer/`;
        const response = await api.get(url, { params: { id } });
        const company = response?.data?.company;
        console.log(company)
        if (company) {
          const locationParts = [company.city_name, company.state_name, company.country_name].filter(Boolean);
          setCompanyData({
            name: company.name || "",
            tagline: company.description || "",
            location: locationParts.join(", ") || "",
            companySize: "Founded: 2010",
            industry: "",
            website: company.website || "",
            logo: company.logo || "",
            banner:company.banner,
            socialLinks: {
              linkedin: company.linkedin || "",
              twitter: company.twitter || "",
              facebook: company.facebook || "",
              instagram: company.instagram || "",
            },
            aboutText: company.description || "",
            email: company.email || "",
            phone: company.phone || "",
            workingHours: company.working_hours || "",
          });
        } else {
          setErrorMessage("Company not found.");
        }
      } catch (err) {
        setErrorMessage("Failed to load company details.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchCompany();
    api
      .get(`jobs/job-by-company/${id}/`)
      .then((response) => {
        const jobData = response.data.map((job: any) => ({
          id: job.id,
          title: job.dynamic_job_data?.['Create Job']?.title || 'Job Title Not Available',
          location: [
            job.dynamic_job_data?.['Address Information']?.city?.name,
            job.dynamic_job_data?.['Address Information']?.state?.name,
            job.dynamic_job_data?.['Address Information']?.country?.name
          ].filter(Boolean).join(', '),
          type: job.dynamic_job_data?.['Create Job']?.type || 'Full-time',
          workMode: job.dynamic_job_data?.['Create Job']?.nature === 'Physical' ? 'On-site' : 'Remote',
          postedDate: new Date(job.updated || job.created),
          salaryRange: job.dynamic_job_data?.['Create Job']?.salary_min && job.dynamic_job_data?.['Create Job']?.salary_max
            ? `₹${parseInt(job.dynamic_job_data['Create Job'].salary_min).toLocaleString()} - ₹${parseInt(job.dynamic_job_data['Create Job'].salary_max).toLocaleString()} ${job.dynamic_job_data['Create Job']?.salary_type || 'yearly'}`
            : 'Salary not specified',
          experienceRange: job.dynamic_job_data?.['Create Job']?.exp_min && job.dynamic_job_data?.['Create Job']?.exp_max
            ? `${job.dynamic_job_data['Create Job'].exp_min} - ${job.dynamic_job_data['Create Job'].exp_max} years`
            : 'Experience not specified'
        }));
        setJobs(jobData);
      })
      .catch((error) => {
        console.error('Error fetching jobs:', error);
        setErrorMessage('Failed to load job listings.');
      });

  }, [id]);

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "about", label: "About" },
    { id: "jobs", label: "Active Jobs" },
    // { id: "reviews", label: "Reviews" },
    // { id: "news", label: "News" },
  ];

  // Jobs are now loaded from the API

  const reviews = [
    {
      id: "1",
      reviewerName: "Rajesh Kumar",
      role: "Senior Developer",
      rating: 5,
      reviewText: "Amazing company culture! Great work-life balance and cutting-edge projects. The team is supportive and management values employee growth. Highly recommend for anyone looking to advance their career in tech.",
      date: new Date(2025, 8, 15),
    },
    {
      id: "2",
      reviewerName: "Priya Sharma",
      role: "Product Designer",
      rating: 4,
      reviewText: "Good learning opportunities and excellent benefits package. The collaborative environment encourages innovation. Some projects can be challenging but that's part of the growth process.",
      date: new Date(2025, 8, 10),
    },
    {
      id: "3",
      reviewerName: "Anonymous",
      role: "DevOps Engineer",
      rating: 5,
      reviewText: "Best decision of my career! Modern tech stack, flexible working hours, and genuinely caring leadership. The company invests heavily in employee development and the compensation is competitive.",
      date: new Date(2025, 7, 28),
      isAnonymous: true,
    },
  ];

  const news = [
    {
      id: "1",
      title: "TechCorp Launches New AI-Powered Platform",
      summary: "Revolutionary platform set to transform enterprise solutions with advanced machine learning capabilities and seamless integration.",
      category: "Product Launch",
      publishedDate: new Date(2025, 9, 15),
    },
    {
      id: "2",
      title: "Expanding to 5 New Countries in 2026",
      summary: "Strategic expansion plan announced to strengthen global presence and bring innovative solutions to new markets worldwide.",
      category: "Company Growth",
      publishedDate: new Date(2025, 9, 10),
    },
    {
      id: "3",
      title: "Recognized as Best Employer of the Year",
      summary: "TechCorp Solutions receives prestigious award for outstanding workplace culture, employee satisfaction, and innovative HR practices.",
      category: "Awards",
      publishedDate: new Date(2025, 9, 1),
    },
  ];

  const ratingDistribution = [
    { stars: 5, count: 28 },
    { stars: 4, count: 10 },
    { stars: 3, count: 3 },
    { stars: 2, count: 1 },
    { stars: 1, count: 0 },
  ];

  // Update activeTab while scrolling based on the section in view
  useEffect(() => {
    const sectionIds = tabs.map((t) => t.id);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const id = (visible[0].target as HTMLElement).id;
          if (id && id !== activeTab) setActiveTab(id);
        }
      },
      {
        root: null,
        threshold: 0.6,
      }
    );

    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [tabs, activeTab]);
  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      const offset = 140; // Account for sticky header and tab navigation
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
    }
    setActiveTab(sectionId);
  };
  return (
    <div className="min-h-screen bg-background">
      {/* Show iframe header when in iframe mode */}
      {/* {iframeUrl && (
        <IframeHeader 
          companyName={companyData.name}
          companyLogo={companyData.logo}
        />
      )} */}

      {/* Back Button & Breadcrumbs - Hidden in iframe mode */}
      <div className={`${iframeUrl ? "hidden" : ""} bg-card border-b border-border`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4 mb-3">
            <Button variant="ghost" size="sm" className="gap-2" asChild>
              <a href="/companies">
                <ArrowLeft className="w-4 h-4" />
                Back
              </a>
            </Button>
          </div>
          <nav className="flex items-center gap-2 text-sm text-muted-foreground">
            <a href="/" className="hover:text-foreground flex items-center gap-1">
              <Home className="w-4 h-4" />
              Home
            </a>
            <span>›</span>
            <a href="/companies" className="hover:text-foreground flex items-center gap-1">
              <Briefcase className="w-4 h-4" />
              Companies
            </a>
            <span>›</span>
            <span className="text-foreground font-medium">{companyData.name || "Company"}</span>
          </nav>
        </div>
      </div>

      {/* Company Header */}
      <CompanyHeader
        companyName={companyData.name || ""}
        websiteUrl={companyData.website || ""}
        averageRating={4.7}
        totalReviews={42}
        onTabChange={setActiveTab}
        logoUrl={companyData.logo}
        bannerUrl={companyData.banner}
        socialLinks={companyData.socialLinks}
      />

      {/* Tabbed Navigation */}
      <TabNavigation tabs={tabs} activeTab={activeTab} onTabChange={scrollToSection} iframe={iframeUrl}/>

      {/* Tab Content */}
      {/* All Sections on Same Page */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Overview Section */}
          {/* <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"> */}
          {isLoading && (
            <div className="min-h-screen flex items-center justify-center">Loading...</div>
          )}
          {!!errorMessage && (
            <div className="flex items-center justify-center text-red-500">{errorMessage}</div>
          )}
        <section id="overview">
          {/* {activeTab === "overview" && ( */}
           <h2 className="text-3xl font-bold text-foreground mb-6">Overview</h2>
          <OverviewTab
            activeJobs={jobs.length}
            foundedYear={2010}
            location={companyData.location || ""}
            companySize={companyData.companySize || ""}
            industry={companyData.industry || ""}
          />
          {/* )} */}
        </section>

        {/* {activeTab === "about" && ( */}
        {/* About Section */}
        <section id="about">
          <h2 className="text-3xl font-bold text-foreground mb-6">About</h2>
          <AboutTab
            aboutText={companyData.aboutText || ""}
            mission="To empower businesses through cutting-edge technology and exceptional service, enabling them to achieve their full potential in the digital era."
            vision="To be the world's most trusted technology partner, driving innovation and creating lasting value for our clients, employees, and communities."
            values={[
              "Innovation First: We constantly push boundaries and embrace new technologies",
              "Customer Success: Our clients' success is our success",
              "Integrity: We conduct business with honesty and transparency",
              "Collaboration: We believe in the power of teamwork",
              "Excellence: We strive for excellence in everything we do",
              "Diversity: We celebrate diverse perspectives and backgrounds",
            ]}
          />
          {/* )} */}
        </section>
        {/* {activeTab === "jobs" && <ActiveJobsTab jobs={jobs} />} */}
        <section id="jobs">
          <h2 className="text-3xl font-bold text-foreground mb-6">Active Jobs</h2>
          <ActiveJobsTab jobs={jobs} />
        </section>
        {/* <section id="reviews">
          <h2 className="text-3xl font-bold text-foreground mb-6">Reviews</h2>
          <ReviewsTab
            reviews={reviews}
            averageRating={4.7}
            totalReviews={42}
            ratingDistribution={ratingDistribution}
          />
        </section>

        <section id="news">
          <h2 className="text-3xl font-bold text-foreground mb-6">News</h2>
          <NewsTab news={news} />
        </section> */}
      </div>

      {/* Show footer in iframe mode with company details */}
      {iframeUrl && (
        <IframeFooter
          companyName={companyData.name}
          companyWebsite={companyData.website}
          companyLogo={companyData.logo}
          companyEmail={companyData.email}  // Replace with actual email field from companyData if available
          companyPhone={companyData.phone}    // Replace with actual phone field from companyData if available
          companyAddress={companyData.location}
          workingHours="test"
          companyLinkedin={companyData.socialLinks?.linkedin}
          companyTwitter={companyData.socialLinks?.twitter}
          companyFacebook={companyData.socialLinks?.facebook}
        />
      )}
    </div>
  );
};

export default CompanyDetails;
