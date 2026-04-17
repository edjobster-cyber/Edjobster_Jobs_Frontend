import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPinIcon, BriefcaseIcon, Trash2Icon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import api from "@/api/axios";

interface SavedJob {
  id: string;
  job_id: string;
  job_title: string;
  company_name: string;
  job_type: string;
  work_mode: string;
  location: string;
  skills: string[];
  saved_at: string;
}

const SavedJobs = () => {
  const navigate = useNavigate();
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);
  console.log(savedJobs);
  useEffect(() => {
    fetchSavedJobs();
  }, []);

  const handleUnauthorized = async (): Promise<boolean> => {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      window.dispatchEvent(new Event('app:logout'));
      return false;
    }

    try {
      const refreshResponse = await api.post('auth/token/refresh/', {
        refresh: refreshToken
      });

      const newAccessToken = refreshResponse.data.access;
      localStorage.setItem('access_token', newAccessToken);
      return true;
    } catch (error) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      window.dispatchEvent(new Event('app:logout'));
      return false;
    }
  };

  const fetchSavedJobs = async () => {
    try {
      setLoading(true);
      const accessToken = localStorage.getItem('access_token');

      if (!accessToken) {
        window.dispatchEvent(new Event('app:logout'));
        return;
      }

      const fetchData = async () => {
        const response = await api.get("candidate/saved-jobs/", {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        });
        console.log(response);
        return response?.data || [];
      };

      let results: any[] = [];
      try {
        results = await fetchData();
      } catch (error: any) {
        if (error?.response?.status === 401) {
          const refreshed = await handleUnauthorized();
          if (refreshed) {
            results = await fetchData();
          } else {
            return;
          }
        } else {
          throw error;
        }
      }
      const mapped: SavedJob[] = results.data.map((item: any) => {
        const d = item?.dynamic_job_data || {};
        const addr = d["Address Information"] || {};
        const createJob = d["Create Job"] || {};
        const cityName = addr?.city?.name;
        const stateName = addr?.state?.name;
        const locName = addr?.location?.name;
        const location = [locName, cityName, stateName].filter(Boolean).join(", ");

        return {
          id: String(item?.id ?? ""),
          job_id: String(item?.id ?? ""),
          job_title: item?.title || createJob?.title || "Untitled",
          company_name: item?.company_name || createJob?.owner?.name || "",
          job_type: item?.type || createJob?.type || "",
          work_mode: createJob?.nature || item?.work_mode || "",
          location,
          skills: Array.isArray(createJob?.speciality) ? createJob.speciality : [],
          saved_at: item?.created || new Date().toISOString(),
          status: item?.job_status || "",
        } as SavedJob;
      });
      setSavedJobs(mapped);
    } catch (error: any) {
      if (error.response?.status === 401) {
        // Token expired or invalid
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        navigate('/auth?redirect=/saved-jobs');
        toast.error('Please sign in again');
      } else {
        toast.error(error.response?.data?.message || 'Failed to load saved jobs');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (jobId: string) => {
    try {
      setRemoving(jobId);
      await api.delete(`candidate/saved-jobs/${jobId}/`);
      setSavedJobs(prev => prev.filter(job => job.id !== jobId));
      toast.success('Job removed from saved list');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to remove job');
    } finally {
      setRemoving(null);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Saved Jobs</h1>
        <p className="text-muted-foreground">Jobs you've bookmarked for later</p>
      </div>

      {savedJobs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No saved jobs yet</p>
            <Button onClick={() => navigate("/jobs")}>Explore Jobs</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {savedJobs.map((job) => (
            <Card key={job.id}>
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <BriefcaseIcon className="h-6 w-6" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg mb-1">{job.job_title} <Badge variant="secondary">{job.status}</Badge></h3>
                    <p className="text-muted-foreground mb-2">{job.company_name}</p>

                    <div className="flex flex-wrap gap-2 mb-3">
                      <Badge variant="secondary">{job.job_type}</Badge>
                      <Badge variant="outline">{job.work_mode}</Badge>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <MapPinIcon className="h-3 w-3 mr-1" />
                        {job.location}
                      </div>
                    </div>

                    {job.skills && job.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-2">
                        {job.skills.slice(0, 5).map((skill: string, idx: number) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <p className="text-xs text-muted-foreground">
                      Saved {formatDistanceToNow(new Date(job.saved_at))} ago
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={() => navigate(`/jobs/${job.id}`)} disabled={job.status !== "In Progress"}>
                      Apply Now
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleRemove(job.id)}
                      disabled={removing === job.id}
                    >
                      {removing === job.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2Icon className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedJobs;
