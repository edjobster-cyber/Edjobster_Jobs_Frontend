import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Briefcase, Clock, Flame, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import api from "@/api/axios";

interface Job {
  id: string;
  title: string;
  location: string;
  type: string;
  workMode: string;
  postedDate: Date;
  isHot?: boolean;
}

interface ActiveJobsTabProps {
  jobs: Job[];
}

const ITEMS_PER_PAGE = 5;

const ActiveJobsTab = ({ jobs }: ActiveJobsTabProps) => {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(jobs.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentJobs = jobs.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const el = document.getElementById('jobs');
      if (el) {
        const offset = 80; // account for sticky header/tabs
        const y = el.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }
  };
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Filter Bar */}
      <Card className="p-4 shadow-soft">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm">All Locations</Button>
          <Button variant="outline" size="sm">All Departments</Button>
          <Button variant="outline" size="sm">Experience Level</Button>
          <Button variant="outline" size="sm">Work Mode</Button>
        </div>
      </Card>

      {/* Job Listings */}
      <div className="grid gap-4">
        {currentJobs.map((job, index) => (
          <Card
            key={job.id}
            onClick={() => window.location.href = `/jobs/${job.id}`}
            className="p-6 shadow-soft hover:shadow-card transition-all cursor-pointer animate-slide-up"
            style={{ animationDelay: `${index * 0.05}s` }}
          >
            <div className="flex flex-col sm:flex-row justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-start gap-3 mb-3">
                  <h3 className="text-xl font-bold text-foreground hover:text-primary transition-colors">
                    {job.title}
                  </h3>
                  {job.isHot && (
                    <Badge variant="destructive" className="gap-1">
                      <Flame className="w-3 h-3" />
                      Hot Job
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    {job.location}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4" />
                    {job.type}
                  </span>
                  <Badge variant="secondary" className="font-normal">
                    {job.workMode}
                  </Badge>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    Posted {format(job.postedDate, 'MMM dd, yyyy')}
                  </span>
                </div>

                <p className="text-sm text-muted-foreground mt-2">
                  Job ID: {job.id}
                </p>
              </div>

              <div className="flex sm:flex-col gap-2">
                <Button asChild className="w-full sm:w-auto">
                  <a href={`/jobs/${job.id}`}>View Details</a>
                </Button>
                <Button variant="outline" className="w-full sm:w-auto"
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
                >Save Job</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            // Show first page, last page, and pages around current page
            let pageNum;
            if (totalPages <= 5) {
              pageNum = i + 1;
            } else if (currentPage <= 3) {
              pageNum = i + 1;
            } else if (currentPage >= totalPages - 2) {
              pageNum = totalPages - 4 + i;
            } else {
              pageNum = currentPage - 2 + i;
            }

            return (
              <Button
                key={pageNum}
                variant={currentPage === pageNum ? "default" : "outline"}
                size="sm"
                onClick={() => handlePageChange(pageNum)}
              >
                {pageNum}
              </Button>
            );
          })}

          <Button
            variant="outline"
            size="icon"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          {totalPages > 5 && (
            <span className="text-sm text-muted-foreground ml-2">
              Page {currentPage} of {totalPages}
            </span>
          )}
        </div>
      )}

      {jobs.length === 0 && (
        <Card className="p-12 text-center shadow-soft">
          <Briefcase className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Active Jobs</h3>
          <p className="text-muted-foreground">Check back soon for new opportunities!</p>
        </Card>
      )}
    </div>
  );
};

export default ActiveJobsTab;
