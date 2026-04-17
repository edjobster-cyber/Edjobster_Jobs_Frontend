// import axios from 'axios';
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
// removed unused axios import
import { Search, MapPin, Briefcase, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import api from "../api/axios";
import { toast } from "sonner";

// Format number similar to Home.tsx (current behavior):
// >= 1,00,000 -> '<lakh> LPA' for integer lakhs, '<x.x>l' for decimals
// >= 1,000   -> '<thousands> k' for integer thousands, '<x.x>k' for decimals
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
export default function Jobs() {
  const [showFilters, setShowFilters] = useState(true);
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const jobsPerPage = 6; // Number of jobs per page
  const [lastSearchQuery, setLastSearchQuery] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const [availableLocations, setAvailableLocations] = useState<string[]>([]);
  const [availableEmploymentTypes, setAvailableEmploymentTypes] = useState<string[]>([]);
  const [availableExperienceBands, setAvailableExperienceBands] = useState<string[]>([]); // 'fresher','1-3','3-5','5+'
  const [availablePostingDateOptions, setAvailablePostingDateOptions] = useState<string[]>([]); // '24h','7d','30d'

  const getDaysAgo = (postedDate: string): string => {
    const posted = new Date(postedDate);
    const now = new Date();

    // Get difference in milliseconds
    const diffMs = now.getTime() - posted.getTime();

    // Convert to days
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "1 day ago";
    return `${diffDays} days ago`;
  }

  const transformJobs = (data: any[]) => {

    return data.map((job) => {
      const jobData = job.dynamic_job_data?.["Create Job"] || {};
      const address = job.dynamic_job_data?.["Address Information"] || {};

      const title = jobData.title || "N/A";
      const company = job.company_name || "Unknown Company";
      const type = jobData.type || "N/A";
      const exp_min = jobData.exp_min || "0";
      const exp_max = jobData.exp_max || "0";
      const experience = `${exp_min}–${exp_max} years`;
      const skills = jobData.speciality || [];
      const salary_min = jobData.salary_min || "0";
      const salary_max = jobData.salary_max || "0";
      const salary_type = jobData.salary_type || "N/A";
      const salary = salary_min && salary_max
        ? `${jobData.currency ? jobData.currency + " " : ""}${shortNumber(Number(salary_min))} - ${shortNumber(Number(salary_max))}${salary_type ? "/" + salary_type : ""}`
        : "-";

      const location = [
        address.city?.name,
        address.state?.name,
        address.country?.name,
      ]
        .filter(Boolean)
        .join(", ");
      const posted = getDaysAgo(job.created);

      return {
        id: job.id,
        title,
        company,
        location,
        type,
        experience,
        skills,
        salary,
        posted,
      };
    });
  };

  // Reusable fetch based on a specific query
  const fetchJobsForQuery = async (query: string) => {
    try {
      setLoading(true);
      setLastSearchQuery(query);
      const res = await api.get("/jobs/search/", {
        params: query ? { search: query } : {},
      });
      const items = res?.data?.results ?? [];
      const transformed = transformJobs(items);
      setJobs(transformed);
      // build dynamic filter options from transformed jobs
      const locations = Array.from(
        new Set(
          transformed
            .map((j: any) => (j.location ? String(j.location).split(",")[0]?.trim() : ""))
            .filter(Boolean)
        )
      );
      const types = Array.from(new Set(transformed.map((j: any) => j.type).filter(Boolean)));
      // compute experience bands present based on parsed min/max from j.experience
      const bandsSet = new Set<string>();
      transformed.forEach((j: any) => {
        const nums = j.experience.match(/\d+/g)?.map(Number) || [];
        const min = nums[0] ?? 0;
        const max = nums[1] ?? nums[0] ?? 0;
        if (min === 0) bandsSet.add("fresher");
        if ((min <= 1 && max >= 1) || (min <= 3 && max >= 1)) bandsSet.add("1-3");
        if ((min <= 3 && max >= 3) || (min <= 5 && max >= 3)) bandsSet.add("3-5");
        if (min >= 5 || max >= 5) bandsSet.add("5+");
      });
      const bands = Array.from(bandsSet);
      // posting date buckets availability
      const daysList = transformed.map(
        (j: any) => parseInt(String(j.posted).replace(/[^\d]/g, "")) || 0
      );
      const has24h = daysList.some((d: number) => d <= 1);
      const has7d = daysList.some((d: number) => d <= 7);
      const has30d = daysList.some((d: number) => d <= 30);
      const postingOptions: string[] = [];
      if (has24h) postingOptions.push("24h");
      if (has7d) postingOptions.push("7d");
      if (has30d) postingOptions.push("30d");
      setAvailableLocations(locations);
      setAvailableEmploymentTypes(types);
      setAvailableExperienceBands(bands);
      setAvailablePostingDateOptions(postingOptions);
      setCurrentPage(1);
    } catch (err) {
      console.error("Error fetching jobs:", err);
      setJobs([]);
      setAvailableLocations([]);
      setAvailableEmploymentTypes([]);
      setAvailableExperienceBands([]);
      setAvailablePostingDateOptions([]);
    } finally {
      setLoading(false);
    }
  };

  // Keep search in URL and refetch on back/forward
  useEffect(() => {
    const urlQuery = (searchParams.get("search") || "").trim();
    setFilters((prev) => ({ ...prev, search: urlQuery, sort: urlQuery ? "relevant" : "recent" }));
    fetchJobsForQuery(urlQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const [filters, setFilters] = useState({
    location: "",
    experience: "",
    employmentType: [] as string[],
    postingDate: "",
    sort: "recent",
    search: "",
  });

  const handleSortChange = (value: string) => {
    setFilters((prev) => ({ ...prev, sort: value }));
  };

  const handleFilterChange = (key: string, value: string | string[]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters((prev) => ({ ...prev, search: e.target.value }));
  };
  const handleSubmitSearch = async () => {
    const query = (filters.search || "").trim();
    const next = new URLSearchParams(searchParams);
    if (query) {
      next.set("search", query);
    } else {
      next.delete("search");
    }
    // Auto-set sort based on whether a search query exists
    setFilters((prev) => ({ ...prev, sort: query ? "relevant" : "recent" }));
    setSearchParams(next);
  };
  // Filter + sort the jobs dynamically
  const filteredJobs = jobs
    .filter((job) => {
      // Location filter
      if (filters.location && !job.location.toLowerCase().includes(filters.location.toLowerCase())) {
        return false;
      }

      // Experience filter
      if (filters.experience) {
        const expRange = job.experience.match(/\d+/g)?.map(Number) || [];
        const [min, max] = expRange;
        if (filters.experience === "fresher" && min > 0) return false;
        if (filters.experience === "1-3" && (min < 1 || max > 3)) return false;
        if (filters.experience === "3-5" && (min < 3 || max > 5)) return false;
        if (filters.experience === "5+" && min < 5) return false;
      }

      // Employment type
      if (
        filters.employmentType.length > 0 &&
        !filters.employmentType.includes(job.type)
      ) {
        return false;
      }

      // Posting Date
      if (filters.postingDate) {
        const diffDays = parseInt(job.posted);
        if (filters.postingDate === "24h" && diffDays > 1) return false;
        if (filters.postingDate === "7d" && diffDays > 7) return false;
        if (filters.postingDate === "30d" && diffDays > 30) return false;
      }


      // Do not perform live text filtering while typing; results come from server on submit

      return true;
    })
    .sort((a, b) => {
      if (filters.sort === "salary") {
        const salaryA = parseInt(a.salary.replace(/[^\d]/g, "")) || 0;
        const salaryB = parseInt(b.salary.replace(/[^\d]/g, "")) || 0;
        return salaryB - salaryA;
      }

      if (filters.sort === "recent") {
        const daysA = parseInt(a.posted.replace(/[^\d]/g, "")) || 0;
        const daysB = parseInt(b.posted.replace(/[^\d]/g, "")) || 0;
        return daysA - daysB; // smaller days = more recent
      }
      if (filters.sort === "relevant") {
        const query = (lastSearchQuery || "").toLowerCase();

        const relevanceA =
          (a.title.toLowerCase().includes(query) ? 2 : 0) +
          (a.skills.some((s: string) => s.toLowerCase().includes(query)) ? 1 : 0);

        const relevanceB =
          (b.title.toLowerCase().includes(query) ? 2 : 0) +
          (b.skills.some((s: string) => s.toLowerCase().includes(query)) ? 1 : 0);

        return relevanceB - relevanceA;
      }

      return 0;
    });

  // Calculate jobs to display
  const indexOfLastJob = currentPage * jobsPerPage;
  const indexOfFirstJob = indexOfLastJob - jobsPerPage;
  const currentJobs = filteredJobs.slice(indexOfFirstJob, indexOfLastJob);

  // Total pages
  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage);

  return (
    <div className="min-h-screen bg-accent">
      <div className="container mx-auto px-4 py-8">
        {/* Search Bar */}
        <Card className="mb-6 shadow-soft">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 flex items-center px-3 border rounded-lg">
                <Search className="h-5 w-5 text-muted-foreground mr-2" />
                <Input
                  type="text"
                  value={filters.search}
                  onChange={handleSearchChange}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSubmitSearch();
                    }
                  }}
                  placeholder="Search jobs, skills, or describe your ideal role..."
                  className="border-0 focus-visible:ring-0"
                />
              </div>
              <Button className="bg-primary hover:bg-primary-hover" onClick={handleSubmitSearch}>
                Search Jobs
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="md:hidden"
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-6 flex-wrap">
          {/* Filters Sidebar */}
          {/* Mobile Filter Overlay */}
          <div className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 ${showFilters ? 'opacity-100 visible' : 'opacity-0 invisible'
            } md:hidden`}
            onClick={() => setShowFilters(false)}></div>

          {/* Filters Sidebar */}
          <div className={`fixed z-50 inset-y-0 left-0 w-72 bg-white sm:bg-transparent p-2 overflow-y-auto transition-transform duration-300 ease-in-out transform md:static md:z-auto md:translate-x-0 md:w-auto
 ${showFilters ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
            } md:block`}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold">Filters</h2>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setShowFilters(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
                <span className="sr-only">Close filters</span>
              </Button>
            </div>
            <div className="space-y-6">
              <Card className="shadow-soft">
                <CardContent className="p-6 space-y-4">

                  {/* Location */}
                  <div>
                    <Label className="font-semibold mb-2 block">Location</Label>
                    <Select
                      value={filters.location}
                      onValueChange={(value) => handleFilterChange("location", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableLocations.map((loc) => (
                          <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Experience */}
                  <div>
                    <Label className="font-semibold mb-2 block">Experience</Label>
                    <Select
                      value={filters.experience}
                      onValueChange={(value) => handleFilterChange("experience", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select experience" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableExperienceBands.includes("fresher") && (
                          <SelectItem value="fresher">Fresher</SelectItem>
                        )}
                        {availableExperienceBands.includes("1-3") && (
                          <SelectItem value="1-3">1–3 years</SelectItem>
                        )}
                        {availableExperienceBands.includes("3-5") && (
                          <SelectItem value="3-5">3–5 years</SelectItem>
                        )}
                        {availableExperienceBands.includes("5+") && (
                          <SelectItem value="5+">5+ years</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Employment Type */}
                  <div>
                    <Label className="font-semibold mb-3 block">Employment Type</Label>
                    <div className="space-y-2">
                      {availableEmploymentTypes.map((type) => (
                        <div key={type} className="flex items-center space-x-2">
                          <Checkbox
                            id={type}
                            checked={filters.employmentType.includes(type)}
                            onCheckedChange={(checked) => {
                              handleFilterChange(
                                "employmentType",
                                checked
                                  ? [...filters.employmentType, type]
                                  : filters.employmentType.filter((t) => t !== type)
                              );
                            }}
                          />
                          <label htmlFor={type} className="text-sm cursor-pointer">
                            {type}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Posting Date */}
                  <div>
                    <Label className="font-semibold mb-2 block">Posting Date</Label>
                    <Select
                      value={filters.postingDate}
                      onValueChange={(value) => handleFilterChange("postingDate", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Any time" />
                      </SelectTrigger>
                      <SelectContent>
                        {availablePostingDateOptions.includes("24h") && (
                          <SelectItem value="24h">Last 24 hours</SelectItem>
                        )}
                        {availablePostingDateOptions.includes("7d") && (
                          <SelectItem value="7d">Last 7 days</SelectItem>
                        )}
                        {availablePostingDateOptions.includes("30d") && (
                          <SelectItem value="30d">Last 30 days</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Reset */}
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() =>
                      setFilters({
                        location: "",
                        experience: "",
                        employmentType: [],
                        postingDate: "",
                        sort: "recent",
                        search: "",
                      })
                    }
                  >
                    Reset Filters
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Job Listings */}
          <div className="flex-1 space-y-4 w-[80%]">
            <div className="flex justify-between items-center mb-4">
              <p className="text-muted-foreground">
                Showing {filteredJobs.length} jobs
              </p>
              <div className="flex items-center space-x-2">
                <p className="text-muted-foreground">
                  Sort by
                </p>
                <Select
                  value={filters.sort}
                  onValueChange={(value) => handleSortChange(value)}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recent">Most Recent</SelectItem>
                    <SelectItem value="relevant">Most Relevant</SelectItem>
                    <SelectItem value="salary">Highest Salary</SelectItem>
                  </SelectContent>
                </Select>

              </div>
            </div>
            <div>
              {/* JOB LIST */}
              <div className="space-y-4">
                {currentJobs.map((job) => (
                  // <Card
                  //   key={job.id}
                  //   className="hover:shadow-soft transition-smooth cursor-pointer"
                  //   onClick={() => {
                  //     const query = (filters.search || "").trim();
                  //     const suffix = query ? `?search=${encodeURIComponent(query)}` : "";
                  //     navigate(`/jobs/${job.id}${suffix}`, { state: { search: query } });
                  //   }}
                  // >
                  //   <CardContent className="p-6">
                  //     <div className="flex justify-between items-start mb-3">
                  //       <div>
                  //         <h3 className="font-semibold text-xl mb-1">{job.title}</h3>
                  //         <p className="text-muted-foreground">{job.company}</p>
                  //       </div>
                  //       <Badge variant="secondary">{job.posted}</Badge>
                  //     </div>

                  //     <div className="space-y-2 mb-4">
                  //       <div className="flex items-center text-sm text-muted-foreground">
                  //         <MapPin className="h-4 w-4 mr-2" />
                  //         {job.location}
                  //       </div>
                  //       <div className="flex items-center text-sm text-muted-foreground">
                  //         <Briefcase className="h-4 w-4 mr-2" />
                  //         {job.type} • {job.experience}
                  //       </div>
                  //     </div>

                  //     <div className="flex flex-wrap gap-2 mb-4">
                  //       {job.skills.map((skill, index) => (
                  //         <Badge key={index} variant="outline">
                  //           {skill}
                  //         </Badge>
                  //       ))}
                  //     </div>

                  //     <div className="flex items-center justify-between pt-4 border-t">
                  //       <span className="font-semibold text-primary text-lg">
                  //         {job.salary}
                  //       </span>
                  //       <div className="flex gap-2 z-1">
                  //         <Button variant="outline" size="sm">
                  //           Save Job
                  //         </Button>
                  //         <Button size="sm" className="bg-primary hover:bg-primary-hover">
                  //           Apply Now
                  //         </Button>
                  //       </div>
                  //     </div>
                  //   </CardContent>
                  // </Card>
                  <Card
                    key={job.id}
                    className="hover:shadow-soft transition-smooth cursor-pointer"
                    onClick={() => {
                      const query = (filters.search || "").trim();
                      const suffix = query ? `?search=${encodeURIComponent(query)}` : "";
                      window.location.href = `/jobs/${job.id}${suffix}`;
                    }}
                  >
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-xl mb-1">{job.title}</h3>
                          <p className="text-muted-foreground">{job.company}</p>
                        </div>
                        <Badge variant="secondary">{job.posted}</Badge>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4 mr-2" />
                          {job.location}
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Briefcase className="h-4 w-4 mr-2" />
                          {job.type} • {job.experience}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 mb-4">
                        {job.skills.map((skill, index) => (
                          <Badge key={index} variant="outline">
                            {skill}
                          </Badge>
                        ))}
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t">
                        <span className="font-semibold text-primary text-lg">
                          {job.salary}
                        </span>
                        <div className="flex gap-2 z-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async (e) => {
                              e.stopPropagation();

                              const saveJob = async () => {
                                try {
                                  const accessToken = localStorage.getItem('access_token');
                                  if (!accessToken) {
                                    window.dispatchEvent(new Event('app:logout'));
                                    return;
                                  }

                                  const response = await api.post("candidate/saved-jobs/",
                                    { job_id: job.id },
                                    {
                                      headers: {
                                        'Authorization': `Bearer ${accessToken}`,
                                        'Content-Type': 'application/json'
                                      }
                                    }
                                  );
                                  toast.success(response.data.message);
                                } catch (err: any) {
                                  // If unauthorized, try to refresh token and retry
                                  if (err?.response?.status === 401) {
                                    try {
                                      const refreshToken = localStorage.getItem('refresh_token');
                                      if (!refreshToken) throw new Error('No refresh token');

                                      const refreshResponse = await api.post('auth/token/refresh/', {
                                        refresh: refreshToken
                                      });

                                      const newAccessToken = refreshResponse.data.access;
                                      localStorage.setItem('access_token', newAccessToken);

                                      // Retry with new token
                                      await saveJob();
                                      return;
                                    } catch (refreshError) {
                                      // If refresh fails, log out
                                      localStorage.removeItem('access_token');
                                      localStorage.removeItem('refresh_token');
                                      window.dispatchEvent(new Event('app:logout'));
                                      return;
                                    }
                                  }
                                  const msg = err?.response?.message || err?.message || "Failed to save job";
                                  toast.error(msg);
                                }
                              };

                              await saveJob();
                            }}
                          >
                            Save Job
                          </Button>
                          <Button
                            size="sm"
                            className="bg-primary hover:bg-primary-hover"
                            onClick={(e) => {
                              // e.stopPropagation(); // 🧠 Prevents card navigation
                              console.log("Apply for job:", job.id);
                              // Your apply logic here
                            }}
                          >
                            Apply Now
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                ))}
              </div>
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-6 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                  >
                    Previous
                  </Button>

                  {/* Always show first page */}
                  <Button
                    variant={currentPage === 1 ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(1)}
                  >
                    1
                  </Button>

                  {/* Show ellipsis if needed */}
                  {currentPage > 3 && (
                    <span className="px-2">...</span>
                  )}

                  {/* Calculate start and end of page range */}
                  {(() => {
                    let start = Math.max(2, currentPage - 2);
                    let end = Math.min(totalPages - 1, currentPage + 2);
                    
                    // Adjust if we're near the start
                    if (currentPage <= 3) {
                      end = Math.min(4, totalPages - 1);
                    }
                    // Adjust if we're near the end
                    else if (currentPage >= totalPages - 2) {
                      start = Math.max(2, totalPages - 3);
                    }

                    const pages = [];
                    for (let i = start; i <= end; i++) {
                      if (i > 1 && i < totalPages) { // Skip if it's first or last page (handled separately)
                        pages.push(
                          <Button
                            key={i}
                            variant={currentPage === i ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(i)}
                          >
                            {i}
                          </Button>
                        );
                      }
                    }
                    return pages;
                  })()}

                  {/* Show ellipsis if needed */}
                  {currentPage < totalPages - 2 && (
                    <span className="px-2">...</span>
                  )}

                  {/* Always show last page if there is more than one page */}
                  {totalPages > 1 && (
                    <Button
                      variant={currentPage === totalPages ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(totalPages)}
                    >
                      {totalPages}
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
