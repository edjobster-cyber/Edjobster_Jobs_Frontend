import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Briefcase,
  MapPin,
  Clock,
  DollarSign,
  GraduationCap,
  Users,
  Calendar,
  Building2,
  Share2,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Copy,
  CheckCircle2,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";
import api from "@/api/axios";

// Format number similar to Home/Jobs pages
// >= 100000 -> '<lakh> LPA' if integer; otherwise '<x.x>l'
// >= 1000   -> '<thousands> k' if integer; otherwise '<x.x>k'
const shortNumber = (n: number) => {
  if (typeof n !== "number" || isNaN(n)) return "";
  if (n >= 100000) {
    const v = n / 100000;
    return Number.isInteger(v) ? `${v}L` : `${parseFloat(v.toFixed(1))}L`;
  }
  if (n >= 1000) {
    const v = n / 1000;
    return Number.isInteger(v) ? `${v}K` : `${parseFloat(v.toFixed(1))}K`;
  }
  return `${n}`;
};

type JobDetailsData = {
  id: number | string;
  title: string;
  company: string;
  companyId?: string | number;
  companyLogo: string;
  location: string;
  jobType: string;
  workMode: string;
  experience: string;
  salary: string;
  postedDate: string;
  lastUpdated: string;
  applicationDeadline: string;
  jobId: string;
  industry: string;
  vacancies: number;
  pincode: string;
  status: string;
  skills: string[];
  education: string;
  description: string;
  benefits: string;
  companyDescription: string;
  companyWebsite: string;
  companySize: string;
  companyIndustry: string;
  responsibilities?: string[];
  requirements?: string[];
  preferredQualifications?: string[];
};

export default function JobDetails() {
  const { id } = useParams();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleRelatedJobClick = (jobId: string | number) => {
    window.scrollTo(0, 0);
    navigate(`/jobs/${jobId}`);
  };
  const location = useLocation();
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [descriptionOpen, setDescriptionOpen] = useState(true);
  const [responsibilitiesOpen, setResponsibilitiesOpen] = useState(true);
  const [requirementsOpen, setRequirementsOpen] = useState(true);
  const [benefitsOpen, setBenefitsOpen] = useState(false);
  const [job, setJob] = useState<JobDetailsData | null>(null);
  const [relatedJobs, setRelatedJobs] = useState([]);
  const [webform, setWebform] = useState<string | undefined>(undefined);
  const [assessment_id, setAssessmentId] = useState<string | undefined>(undefined);

  // Update meta tags when job data is loaded
  const updateMetaTags = (jobData: any) => {
    if (typeof window !== 'undefined' && window.updateMetaTags) {
      window.updateMetaTags({
        title: `${jobData.title} at ${jobData.company} | Edjobster`,
        description: `Apply for ${jobData.title} at ${jobData.company} in ${jobData.location}. ${jobData.description.substring(0, 150)}...`,
        url: window.location.href,
        image: jobData.companyLogo || 'https://edjobster.com/logo.png',
        ogType: 'article',
        siteName: 'Edjobster - Job Portal',
        twitterCard: 'summary_large_image',
        twitterSite: '@edjobster',
        twitterCreator: '@edjobster'
      });
    }
  };

  // Scroll to top on component mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    api
      .get(`jobs/job-details-career/${id}/`)
      .then((res) => {
        const data = res.data?.data;

        if (!data) return;

        const createJobData = data.dynamic_job_data?.["Create Job"];
        const addressInfo = data.dynamic_job_data?.["Address Information"];
        const descriptionInfo = data.dynamic_job_data?.["Description Information"]?.description;
        const city = addressInfo?.city?.name;
        const state = addressInfo?.state?.name;
        const speciality = createJobData?.speciality;

        const formattedJob: JobDetailsData = {
          id: data.id,
          title: createJobData?.title || "N/A",
          company: data.company_name || "N/A",
          companyId: data.company || data.company_id || createJobData?.owner?.id,
          companyLogo: data.company_logo || "",
          location: [city, state].filter(Boolean).join(", "),
          jobType: createJobData?.type || "N/A",
          workMode: createJobData?.nature || "N/A",
          experience: `${createJobData?.exp_min || 0} - ${createJobData?.exp_max || 0} years`,
          salary: createJobData?.salary_min && createJobData?.salary_max
            ? `${createJobData.currency ? createJobData.currency + " " : ""}${shortNumber(Number(createJobData?.salary_min))} - ${shortNumber(Number(createJobData?.salary_max))}${createJobData?.salary_type ? "/" + createJobData?.salary_type : ""}`
            : "-",
          postedDate: new Date(data.created).toDateString(),
          lastUpdated: new Date(data.updated).toDateString(),
          applicationDeadline: data.targetdate ? new Date(data.targetdate).toDateString() : "Not specified",
          jobId: `JOB-${data.id}`,
          industry: createJobData?.department?.name || "General",
          vacancies: Number(createJobData?.vacancies || 1),
          pincode: addressInfo?.pincode || "N/A",
          status: data.job_status || "Active",
          skills: Array.isArray(speciality) ? speciality : speciality ? [speciality] : [],
          education: createJobData?.educations || "N/A",
          description: descriptionInfo?.job_description || "",
          benefits: descriptionInfo?.benefits || "",
          companyDescription: `Company: ${data.company_name || "N/A"} — A dynamic organization committed to innovation.`,
          companyWebsite: data.job_link || "#",
          companySize: "Not specified",
          companyIndustry: createJobData?.department?.name || "N/A",
          responsibilities: Array.isArray(descriptionInfo?.job_responsibilities)
            ? descriptionInfo?.job_responsibilities
            : undefined,
          requirements: descriptionInfo?.requirements || "",
          preferredQualifications: Array.isArray(descriptionInfo?.preferred_qualifications)
            ? descriptionInfo?.preferred_qualifications
            : undefined,
        };

        setJob(formattedJob);
        setWebform(data.webform);
        setAssessmentId(data.assesment);
        setIsSaved(data.is_saved);

        // Update meta tags with job data
        updateMetaTags(formattedJob);
        console.log(data)

      })
      .catch((err) => console.error("Error:", err));
  }, [id]);

  useEffect(() => {
    if (!job?.title || !job?.id) return;
    api.post('/jobs/related-jobs/', { title: job.title, id: job.id })
      .then(res => {
        // Map to the UI format you want
        const related = (res.data.related_jobs || []).map((rj) => {
          const createJob = rj.dynamic_job_data?.["Create Job"] || {};
          const address = rj.dynamic_job_data?.["Address Information"] || {};
          return {
            id: rj.id,
            title: createJob.title || rj.title || "",
            company: rj.company_name || createJob.owner?.name || "",
            type: createJob.type || createJob.job_type || "",
            location: address.city?.name
              ? `${address.city.name}${address.state?.name ? ", " + address.state.name : ""}`
              : "",
            salary: createJob.salary_min && createJob.salary_max
              ? `${createJob.currency ? createJob.currency + ' ' : ''}${shortNumber(Number(createJob.salary_min))} - ${shortNumber(Number(createJob.salary_max))}${createJob.salary_type ? '/' + createJob.salary_type : ''}`
              : "",
          };
        });
        setRelatedJobs(related);
      })
      .catch(() => setRelatedJobs([]));
  }, [job?.title, job?.id]);

  const formatDateForSchema = (dateString?: string) => {
    if (!dateString) return undefined;
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? undefined : date.toISOString();
  };

  const injectJobSchema = (job: JobDetailsData) => {
    // Remove any existing schema
    const existing = document.getElementById("jobposting-schema");
    if (existing) existing.remove();

    const schema = {
      "@context": "https://schema.org",
      "@type": "JobPosting",
      "title": job.title,
      "description": job.description,
      "datePosted": formatDateForSchema(job.postedDate)?.split("T")[0],
      "validThrough": formatDateForSchema(job.applicationDeadline),
      "employmentType": job.jobType?.toUpperCase().replace(" ", "_"),
      "hiringOrganization": {
        "@type": "Organization",
        "name": job.company,
        "sameAs": "https://jobs.edjobster.com",
        "logo": job.companyLogo || "https://jobs.edjobster.com/static/images/logo.png",
      },
      "jobLocation": {
        "@type": "Place",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": job.location,
          "addressCountry": "IN",
        },
      },
      "baseSalary": job.salary
        ? {
          "@type": "MonetaryAmount",
          "currency": "INR",
          "value": {
            "@type": "QuantitativeValue",
            "unitText": "YEAR",
          },
        }
        : undefined,
      "url": `https://jobs.edjobster.com/jobs/${job.id}`,
    };

    const script = document.createElement("script");
    script.id = "jobposting-schema";
    script.type = "application/ld+json";
    script.text = JSON.stringify(schema);
    document.head.appendChild(script);
  };

  useEffect(() => {
  if (job) {
    injectJobSchema(job);
  }
}, [job]);


  if (!job) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <p className="text-muted-foreground">Loading job details...</p>
      </div>
    );
  }

  // const relatedJobs = [
  //   {
  //     id: 2,
  //     title: "Full Stack Developer",
  //     company: "TechCorp Solutions",
  //     location: "Bangalore, Karnataka",
  //     type: "Full-time",
  //     salary: "₹18-25 LPA",
  //   },
  // ];

  const handleSaveJob = async () => {
    if (!id || saving) return;
    try {
      setSaving(true);
      if (!isSaved) {
        await api.post("/candidate/saved-jobs/", { job_id: id });
        setIsSaved(true);
        toast({
          title: "Job saved successfully",
          description: "You can view this job later in your saved jobs",
        });
      } else {
        await api.delete(`/candidate/saved-jobs/${id}/`);
        setIsSaved(false);
        toast({
          title: "Job removed from saved list",
          description: "Job has been removed from your saved jobs",
        });
      }
    } catch (err: any) {
      toast({
        title: "Action failed",
        description: err?.response?.data?.message || err?.message || "Unable to update saved jobs",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Link copied!",
      description: "Job link has been copied to clipboard",
    });
  };

  const handleShare = (platform: string) => {
    if (!job) return;
    
    const jobTitle = encodeURIComponent(`${job.title} at ${job.company}`);
    const jobUrl = encodeURIComponent(window.location.href);
    const message = encodeURIComponent(`Check out this job opportunity: ${job.title} at ${job.company} - ${job.location}`);
    
    let shareUrl = '';
    
    switch (platform) {
      case 'LinkedIn':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${jobUrl}`;
        break;
        
      case 'Twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${message}&url=${jobUrl}`;
        break;
        
      case 'Facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${jobUrl}&quote=${message}`;
        break;
        
      case 'WhatsApp':
        shareUrl = `https://wa.me/?text=${message}%0A${jobUrl}`;
        break;
        
      default:
        toast({
          title: "Sharing not supported",
          description: `Sharing to ${platform} is not currently supported.`,
          variant: "destructive",
        });
        return;
    }
    
    // Open the share URL in a new tab
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
    
    toast({
      title: `Sharing to ${platform}`,
      description: `Opening ${platform} in a new tab...`,
    });
  };

  const handleApply = () => {
    const urlParams = new URLSearchParams(location.search);
    const fromState = (location.state as any)?.search || "";
    const fromQuery = urlParams.get("search") || "";
    const search = fromState || fromQuery;
    
    // Preserve all query parameters
    const searchParams = new URLSearchParams();
    if (search) searchParams.set('search', search);
    
    // Add all other query parameters from current URL
    urlParams.forEach((value, key) => {
      if (key !== 'search') {
        searchParams.set(key, value);
      }
    });
    
    const queryString = searchParams.toString();
    const suffix = queryString ? `?${queryString}` : "";
    
    navigate(`/jobs/${id}/${webform}/apply${suffix}`, { 
      state: { 
        companyName: job?.company, 
        jobTitle: job?.title, 
        search, 
        assessment_id: assessment_id 
      } 
    });
  };

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <div className="bg-background border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          {/* <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/jobs">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Jobs
                </Button>
              </Link>
            </div>
            <Button onClick={handleApply} size="lg">
              Apply Now
            </Button>
          </div> */}
          <div className="flex items-center gap-3">
            {(() => {
              const urlParams = new URLSearchParams(location.search);
              const fromState = (location.state as any)?.search || "";
              const fromQuery = urlParams.get("search") || "";
              const search = fromState || fromQuery;
              const backHref = `/jobs${search ? `?search=${encodeURIComponent(search)}` : ""}`;
              return (
                <a href={backHref} state={{ search }}>
                  <Button variant="ghost" size="icon">
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                </a>
              );
            })()}
            <div className="flex-1 min-w-0">
              <h1 className="text-lg md:text-xl font-semibold truncate">{job.title}</h1>
              <p className="text-sm text-muted-foreground truncate">{job.company}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Breadcrumb */}
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <a href="/">Home</a>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <a href="/jobs">Jobs</a>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{job.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Job Header Card */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
              <div className="flex gap-4">
                <div className="text-5xl">
                  {job.companyLogo && job.companyLogo.startsWith("http") ? (
                    <img src={job.companyLogo} alt={job.company} className="h-12 w-12 object-contain rounded-full border bg-white" />
                  ) : (
                    <span>{job.companyLogo}</span>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h1 className="text-3xl font-bold text-foreground">{job.title}</h1>
                    <Badge variant={job.status === "Active" ? "default" : "secondary"}>
                      {job.status}
                    </Badge>
                  </div>
                  <h2 className="text-xl text-muted-foreground mb-4">
                    {job.companyId ? (
                      <a href={`/company/${job.companyId}`}>{job.company}</a>
                    ) : (
                      job.company
                    )}
                  </h2>

                  <div className="flex flex-wrap gap-3 mb-4">
                    <Badge variant="secondary" className="gap-1">
                      <Briefcase className="h-3 w-3" />
                      {job.jobType}
                    </Badge>
                    <Badge variant="secondary" className="gap-1">
                      <Building2 className="h-3 w-3" />
                      {job.workMode}
                    </Badge>
                    <Badge variant="secondary" className="gap-1">
                      <MapPin className="h-3 w-3" />
                      {job.location}
                    </Badge>
                    <Badge variant="secondary" className="gap-1">
                      <Calendar className="h-3 w-3" />
                      Posted {job.postedDate}
                    </Badge>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    Last Updated: {job.lastUpdated} | Job ID: {job.jobId}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 md:flex-col">
                <Button onClick={handleApply} size="lg" className="flex-1 md:flex-none">
                  Apply Now
                </Button>
                <Button
                  variant={isSaved ? "default" : "outline"}
                  size="lg"
                  onClick={handleSaveJob}
                  disabled={saving}
                  className="flex-1 md:flex-none"
                >
                  <Bookmark className={`mr-2 h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                  {saving ? "Saving..." : isSaved ? "Saved" : "Save Job"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Job Info Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center text-center">
                    <Clock className="h-8 w-8 text-primary mb-2" />
                    <p className="text-xs text-muted-foreground mb-1">Experience</p>
                    <p className="font-semibold">{job.experience}</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center text-center">
                    <DollarSign className="h-8 w-8 text-primary mb-2" />
                    <p className="text-xs text-muted-foreground mb-1">Salary</p>
                    <p className="font-semibold">{job.salary}</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center text-center">
                    <Users className="h-8 w-8 text-primary mb-2" />
                    <p className="text-xs text-muted-foreground mb-1">Vacancies</p>
                    <p className="font-semibold">{job.vacancies} positions</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center text-center">
                    <GraduationCap className="h-8 w-8 text-primary mb-2" />
                    <p className="text-xs text-muted-foreground mb-1">Education</p>
                    <p className="font-semibold">{job.education}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Skills */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  Required Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {job?.skills?.map((skill, index) => (
                    <Badge key={index} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Job Description */}
            {/* <Card>
              <Collapsible open={descriptionOpen} onOpenChange={setDescriptionOpen}>
                <CardHeader>
                  <CollapsibleTrigger className="w-full">
                    <CardTitle className="flex items-center justify-between">
                      <span>About the Role</span>
                      {descriptionOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </CardTitle>
                  </CollapsibleTrigger>
                </CardHeader>
                <CollapsibleContent>
                  <CardContent>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card> */}

            {/* Responsibilities */}
            <Card>
              <Collapsible open={responsibilitiesOpen} onOpenChange={setResponsibilitiesOpen}>
                <CardHeader>
                  <CollapsibleTrigger className="w-full">
                    <CardTitle className="flex items-center justify-between">
                      {/* <span>Key Responsibilities</span> */}
                      <span>Job Description</span>
                      {responsibilitiesOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </CardTitle>
                  </CollapsibleTrigger>
                </CardHeader>
                <CollapsibleContent>
                  <CardContent>
                    <ul className="space-y-2">
                      {/* {job?.responsibilities?.map((item, index) => (
                        <li key={index} className="flex gap-3">
                          <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                          <span className="text-muted-foreground">{item}</span>
                        </li>
                      ))} */}
                      <div
                        dangerouslySetInnerHTML={{ __html: job?.description }}
                        style={{ lineHeight: "1.6", fontSize: "1rem" }}
                      />
                      {/* {job?.description} */}
                    </ul>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>

            {/* Requirements */}
            <Card>
              <Collapsible open={requirementsOpen} onOpenChange={setRequirementsOpen}>
                <CardHeader>
                  <CollapsibleTrigger className="w-full">
                    <CardTitle className="flex items-start justify-between">
                      <span className="text-left">Requirements & Qualifications</span>
                      {requirementsOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </CardTitle>
                  </CollapsibleTrigger>
                </CardHeader>
                <CollapsibleContent>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold mb-2">Required Qualifications</h4>
                        <ul className="space-y-2">
                          {/* {job?.requirements?.map((item, index) => (
                            <li key={index} className="flex gap-3">
                              <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                              <span className="text-muted-foreground">{item}</span>
                            </li>
                          ))} */}
                          <div
                            dangerouslySetInnerHTML={{ __html: job?.requirements }}
                            style={{ lineHeight: "1.6", fontSize: "1rem" }}
                          />
                          {/* {job?.requirements} */}
                        </ul>
                      </div>
                      <Separator />
                      {/* <div>
                        <h4 className="font-semibold mb-2">Preferred Qualifications</h4>
                        <ul className="space-y-2">
                          {job?.preferredQualifications?.map((item, index) => (
                            <li key={index} className="flex gap-3">
                              <CheckCircle2 className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                              <span className="text-muted-foreground">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <Separator /> */}
                      <div>
                        <h4 className="font-semibold mb-2">Education</h4>
                        <p className="text-muted-foreground">{job.education}</p>
                      </div>
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>

            {/* Benefits */}
            <Card>
              <Collapsible open={benefitsOpen} onOpenChange={setBenefitsOpen}>
                <CardHeader>
                  <CollapsibleTrigger className="w-full">
                    <CardTitle className="flex items-center justify-between">
                      <span>Benefits & Perks</span>
                      {benefitsOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </CardTitle>
                  </CollapsibleTrigger>
                </CardHeader>
                <CollapsibleContent>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* {job?.benefits?.map((benefit, index) => (
                        <div key={index} className="flex gap-3 p-3 rounded-lg bg-accent/50">
                          <span className="text-2xl">{benefit.icon}</span>
                          <div>
                            <h4 className="font-semibold mb-1">{benefit.title}</h4>
                            <p className="text-sm text-muted-foreground">{benefit.desc}</p>
                          </div>
                        </div>
                      ))} */}
                      <div
                        dangerouslySetInnerHTML={{ __html: job?.benefits }}
                        style={{ lineHeight: "1.6", fontSize: "1rem" }}
                      />
                      {/* {job?.benefits} */}
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>

            {/* Additional Information */}
            <Card>
              <CardHeader>
                <CardTitle>Additional Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Job ID</p>
                    <p className="font-semibold text-sm">{job.jobId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Industry</p>
                    <p className="font-semibold text-sm">{job.industry}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Pincode</p>
                    <p className="font-semibold text-sm">{job.pincode}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Application Deadline</p>
                    <p className="font-semibold text-sm">{job.applicationDeadline}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Vacancies</p>
                    <p className="font-semibold text-sm">{job.vacancies} positions</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Posted On</p>
                    <p className="font-semibold text-sm">{job.postedDate}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Social Sharing */}
            <Card>
              <CardHeader>
                <CardTitle>Share this Job</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopyLink}>
                    <Copy className="mr-2 h-4 w-4" />
                    Copy Link
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleShare("LinkedIn")}>
                    <Share2 className="mr-2 h-4 w-4" />
                    LinkedIn
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleShare("WhatsApp")}>
                    <Share2 className="mr-2 h-4 w-4" />
                    WhatsApp
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleShare("Twitter")}>
                    <Share2 className="mr-2 h-4 w-4" />
                    Twitter
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleShare("Facebook")}>
                    <Share2 className="mr-2 h-4 w-4" />
                    Facebook
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Apply Card - Sticky */}
            {/* <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Apply for this Job</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={handleApply} className="w-full" size="lg">
                  Apply Now
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleSaveJob}
                >
                  <Bookmark className={`mr-2 h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                  {isSaved ? "Saved" : "Save Job"}
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  Applications close on {job.applicationDeadline}
                </p>
              </CardContent>
            </Card> */}

            {/* Company Overview */}
            <Card>
              <CardHeader>
                <CardTitle>About {job.company}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">
                    {job.companyLogo && job.companyLogo.startsWith("http") ? (
                      <img src={job.companyLogo} alt={job.company} className="h-12 w-12 object-contain rounded-full border bg-white" />
                    ) : (
                      <span>{job.companyLogo}</span>
                    )}
                  </span>
                  <div>
                    <h3 className="font-semibold">
                      {job.companyId ? (
                        <a href={`/company/${job.companyId}`}>{job.company}</a>
                      ) : (
                        job.company
                      )}
                    </h3>
                    <p className="text-sm text-muted-foreground">{job.companyIndustry}</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{job.companyDescription}</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{job.companySize}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span>{job.companyIndustry}</span>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <Button variant="outline" className="w-full" asChild>
                    <a href={`/company/${job.companyId}`}>
                      View all jobs from {job.company}
                    </a>
                  </Button>
                  <Button variant="ghost" className="w-full" asChild>
                    <a href={job.companyWebsite} target="_blank" rel="noopener noreferrer">
                      Visit Website
                      <ExternalLink className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Related Jobs */}
            <Card>
              <CardHeader>
                <CardTitle>Related Jobs</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {relatedJobs.length === 0 && (
                  <div className="text-muted-foreground text-sm">No related jobs found.</div>
                )}
                {relatedJobs.map((relatedJob) => (
                  <div key={relatedJob.id} className="p-3 rounded-lg border hover:border-primary transition-colors">
                    <h4 className="font-semibold mb-2">{relatedJob.title}</h4>
                    <p className="text-sm text-muted-foreground mb-2">{relatedJob.company}</p>
                    <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      <span>{relatedJob.location}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-xs">{relatedJob.type}</Badge>
                      <Button size="sm" variant="outline" asChild>
                        <div onClick={() => handleRelatedJobClick(relatedJob.id)} className="cursor-pointer">View</div>
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Bottom CTA */}
        <Card className="mt-6">
          <CardContent className="py-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-lg mb-1">Ready to apply?</h3>
                <p className="text-sm text-muted-foreground">
                  Submit your application before {job.applicationDeadline}
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleApply} size="lg">
                  Apply Now
                </Button>
                <Button variant="outline" size="lg" asChild>
                  {(() => {
                    const urlParams = new URLSearchParams(location.search);
                    const fromState = (location.state as any)?.search || "";
                    const fromQuery = urlParams.get("search") || "";
                    const search = fromState || fromQuery;
                    const backHref = `/jobs${search ? `?search=${encodeURIComponent(search)}` : ""}`;
                    return <a href={backHref} state={{ search }}>Back to all jobs</a>;
                  })()}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer Label */}
        <div className="mt-6 text-center">
          <p className="text-xs text-muted-foreground">
            Powered by <span className="font-semibold">Edjobster ATS</span>
          </p>
        </div>
      </div>

      {/* Sticky Mobile Apply Button */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t lg:hidden z-50">
        <Button onClick={handleApply} className="w-full" size="lg">
          Apply Now
        </Button>
      </div>
    </div>
  );
}
