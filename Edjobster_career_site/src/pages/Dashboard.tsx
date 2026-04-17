import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BookmarkIcon, FileTextIcon, CalendarIcon, EyeIcon, Upload, Briefcase } from "lucide-react";
import { toast } from "sonner";
import api from "@/api/axios";

interface Application {
  id: string;
  job_title: string;
  company_name: string;
  job_type: string;
  location: string;
  status: keyof typeof statusConfig;
  applied_at: string;
  last_updated: string;
}

type ResumeInfo = {
  id: string;
  resume: string;
  candidate?: number;
  created_at?: string;
  updated_at?: string;
  message?: string;
};

const statusConfig = {
  submitted: { label: 'Submitted', color: 'bg-blue-100 text-blue-800' },
  reviewing: { label: 'Under Review', color: 'bg-yellow-100 text-yellow-800' },
  interview: { label: 'Interview', color: 'bg-purple-100 text-purple-800' },
  offered: { label: 'Offered', color: 'bg-green-100 text-green-800' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800' },
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({
    applications: 0,
    interviewsScheduled: 0,
    savedJobs: 0,
    profileCompletion: 0,
  });
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeInfo, setResumeInfo] = useState<ResumeInfo | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resolveMediaUrl = (path?: string) => {
    if (!path) return undefined as unknown as string;
    if (path.startsWith('blob:')) return path;
    if (/^https?:\/\//i.test(path)) return path;
    try {
      const base = (api.defaults.baseURL || window.location.origin) as string;
      const origin = new URL(base, window.location.origin).origin;
      return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
    } catch {
      return path;
    }
  };
  // const interview =candidate/candidate-status-by-site/

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get("candidate/candidate-profile/");
        setProfile({
          avatar_url: res.data.data.profile_photo,
          full_name: res.data.data.data.profile.full_name,
          profile_completion: res.data.data.data.profile.profile_completion
        });
      } catch (error) {
        console.error('Error fetching profile:', error);
      }
    };

    fetchProfile();
  }, []);

  const handleResumeClick = () => {
    fileInputRef.current?.click();
  };

  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadingResume) return;

    const upload = async () => {
      const form = new FormData();
      form.append("resume", file);

      // If we have resume info with data array and it's not empty, update existing
      const shouldUpdate = resumeInfo &&
        (Array.isArray(resumeInfo.data) ? resumeInfo.data.length > 0 : resumeInfo.id);

      const url = shouldUpdate
        ? `candidate/candidate-resume/${Array.isArray(resumeInfo?.data) ? resumeInfo.data[0]?.id : resumeInfo?.id}/`
        : "candidate/candidate-resume/";

      const config = {
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'multipart/form-data'
        }
      };

      return shouldUpdate
        ? api.put(url, form, config)
        : api.post(url, form, config);
    };

    const doUpload = async () => {
      try {
        setUploadingResume(true);
        const resp = await upload();
        setResumeInfo(resp?.data || null);

        toast.success(resp?.data?.message || "Resume uploaded successfully");
        fetchResumeInfo();
      } catch (error: any) {
        if (error?.response?.status === 401) {
          const refreshed = await handleUnauthorized();
          if (refreshed) {
            try {
              const resp = await upload();
              setResumeInfo(resp?.data || null);
              toast.success(resp?.data?.message || "Resume uploaded successfully");
            } catch (innerErr: any) {
              toast.error(innerErr?.response?.data?.message || "Failed to upload resume");
            }
          }
        } else {
          toast.error(error?.response?.data?.message || "Failed to upload resume");
        }
      } finally {
        setUploadingResume(false);
        // allow selecting the same file again
        e.currentTarget.value = "";
      }
    };

    doUpload();
  };

  const handleRemoveResume = async () => {
    if (!resumeInfo) return;
    try {
      setUploadingResume(true);
      // Handle both array and direct object responses
      const resumeId = Array.isArray(resumeInfo.data)
        ? resumeInfo.data[0]?.id
        : resumeInfo.id;

      if (!resumeId) {
        throw new Error("No resume ID found");
      }

      await api.delete(`candidate/candidate-resume/${resumeId}/`, {
        headers: getAuthHeaders()
      });

      setResumeInfo(null);
      toast.success("Resume removed");
    } catch (error: any) {
      if (error?.response?.status === 401) {
        const refreshed = await handleUnauthorized();
        if (refreshed) {
          try {
            const resumeId = Array.isArray(resumeInfo.data)
              ? resumeInfo.data[0]?.id
              : resumeInfo.id;

            if (resumeId) {
              await api.delete(`candidate/candidate-resume/${resumeId}/`, {
                headers: getAuthHeaders()
              });
              setResumeInfo(null);
              toast.success("Resume removed");
            }
          } catch (innerErr: any) {
            console.error('Error removing resume:', innerErr);
            toast.error(innerErr?.response?.data?.message || "Failed to remove resume");
          }
        }
      } else {
        console.error('Error removing resume:', error);
        toast.error(error?.response?.data?.message || "Failed to remove resume");
      }
    } finally {
      setUploadingResume(false);
    }
  };

  const fetchResumeInfo = async () => {
    try {
      const resp = await api.get("candidate/candidate-resume/", {
        headers: getAuthHeaders()
      });

      // Handle empty data array case
      if (resp?.data && Array.isArray(resp.data.data) && resp.data.data.length === 0) {
        setResumeInfo(null);
      } else {
        setResumeInfo(resp?.data || null);
      }
    } catch (error: any) {
      if (error?.response?.status === 401) {
        const refreshed = await handleUnauthorized();
        if (refreshed) {
          try {
            const resp = await api.get("candidate/candidate-resume/", {
              headers: getAuthHeaders()
            });
            // Handle empty data array case in retry
            if (resp?.data && Array.isArray(resp.data.data) && resp.data.data.length === 0) {
              setResumeInfo(null);
            } else {
              setResumeInfo(resp?.data || null);
            }
          } catch (innerErr: any) {
            if (innerErr?.response?.status === 404) {
              setResumeInfo(null);
            }
          }
        }
      } else if (error?.response?.status === 404) {
        setResumeInfo(null);
      }
    }
  };

  useEffect(() => {
    checkUser();
    fetchApplications();
    fetchSavedJobs();
    fetchResumeInfo();
    fetchCandidateStatus();
  }, []);

  const fetchCandidateStatus = async () => {
    try {
      const response = await api.get('candidate/candidate-interview-status/');
      setStats(prevStats => ({
        ...prevStats,
        interviewsScheduled: response.data.interview
      }))
    } catch (error) {
      console.error('Error fetching candidate status:', error);
      if (error?.response?.status === 401) {
        const refreshed = await handleUnauthorized();
        if (refreshed) {
          // Retry the request with the new token
          return fetchCandidateStatus();
        }
      }
    }
  };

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
        setStats(prev => ({
          ...prev,
          savedJobs: response?.data?.data?.length || 0
        }));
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

      const mapped = results.map((item: any) => {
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
        };
      });

      // setStats(prev => ({
      //   ...prev,
      //   savedJobs: mapped.length
      // }));

    } catch (error: any) {
      if (error.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        navigate('/auth?redirect=/saved-jobs');
        toast.error('Please sign in again');
      } else {
        // toast.error(error.response?.data?.message || 'Failed to load saved jobs');
      }
    } finally {
      setLoading(false);
    }
  };


  const checkUser = async () => {
    // const { data: { session } } = await supabase.auth.getSession();
    // if (!session) {
    //   navigate("/auth");
    //   return;
    // }
    // setUser(session.user);
  };

  const fetchApplications = async () => {
    try {
      setLoading(true);

      const fetchWithToken = async () => {
        const response = await api.get("candidate/candidate-list/");
        setStats(prev => ({
          ...prev,
          appliedJobs: response?.data?.length || 0
        }));
        return response?.data?.results?.results || [];
      };

      let items: any[] = [];
      try {
        items = await fetchWithToken();
      } catch (error: any) {
        if (error.response?.status === 401) {
          const refreshed = await handleUnauthorized();
          if (refreshed) {
            items = await fetchWithToken();
          } else {
            return;
          }
        } else {
          throw error;
        }
      }

      const mapped: Application[] = items.map((item: any) => {
        const d = item?.dynamic_job_data || {};
        const createJob = d["Create Job"] || {};
        const address = d["Address Information"] || {};
        const location = [
          address?.city?.name,
          address?.state?.name,
          address?.country?.name,
        ]
          .filter(Boolean)
          .join(", ");
        return {
          id: String(item.id),
          job_title: createJob.title || item.title || "",
          company_name: item.company_name || "",
          job_type: createJob.type || "",
          location,
          status: ("submitted" as keyof typeof statusConfig),
          applied_at: item.created || new Date().toISOString(),
          last_updated: item.updated || item.created || new Date().toISOString(),
        };
      });

      setApplications(mapped);

      // Update stats with the number of applications
      // setStats(prev => ({
      //   ...prev,
      //   appliedJobs: mapped.length,
      //   interviewsScheduled: mapped.filter(app => app.status === 'interview').length
      // }));

    } catch (error: any) {
      console.error('Error in fetchApplications:', error);
      if (error.response?.status === 401) {
        // Already handled in the inner try-catch
      } else {
        toast.error(error.response?.data?.message || 'Failed to load applications');
      }
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "U";
  };

  const getFileName = (path?: string) => {
    if (!path) return "";
    try {
      return path.split("/").pop() || path;
    } catch {
      return path;
    }
  };

  const getAuthHeaders = () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      window.dispatchEvent(new Event('app:logout'));
      throw new Error('No access token');
    }
    return { Authorization: `Bearer ${token}` };
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Welcome Section */}
      <div className="flex items-center gap-4 mb-8">
        <Avatar className="h-16 w-16">
          <AvatarImage src={resolveMediaUrl(profile?.avatar_url)} />
          <AvatarFallback>{getInitials(profile?.full_name || user?.email)}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-3xl font-bold">Welcome back, {profile?.full_name || user?.email?.split("@")[0]}!</h1>
          <p className="text-muted-foreground">Track your job search progress</p>
        </div>
      </div>

      {/* Profile Completion */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Profile Completion</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Your profile is {profile?.profile_completion || 0}% complete</span>
              <span className="font-medium">{profile?.profile_completion || 0}%</span>
            </div>
            <Progress value={profile?.profile_completion || 0} />
            <p className="text-sm text-muted-foreground mt-2">
              Complete your profile to increase visibility to recruiters
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Saved Jobs</CardTitle>
            <BookmarkIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.savedJobs}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Applied Jobs</CardTitle>
            <FileTextIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.appliedJobs}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Interviews Scheduled</CardTitle>
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.interviewsScheduled}</div>
          </CardContent>
        </Card>

        {/* <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Profile Views</CardTitle>
            <EyeIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.profileViews}</div>
          </CardContent>
        </Card> */}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {resumeInfo?.data?.length > 0 ? (
          <div className="h-auto py-6 flex flex-col items-center justify-center gap-2 border rounded-md">
            <span className="text-sm text-muted-foreground break-all">{getFileName(resumeInfo?.data[0]?.resume)}</span>
            <div className="flex gap-2 mt-2">
              <Button size="sm" variant="outline" onClick={handleResumeClick} disabled={uploadingResume}>Change</Button>
              <Button size="sm" variant="destructive" onClick={handleRemoveResume} disabled={uploadingResume}>Remove</Button>
            </div>
          </div>
        ) : (
          <>
            <Button
              size="lg"
              className="h-auto py-6 flex-col gap-2"
              onClick={handleResumeClick}
              disabled={uploadingResume}
            >
              <Upload className="h-6 w-6" />
              <span>{uploadingResume ? "Uploading..." : "Upload/Update Resume"}</span>
            </Button>
          </>
        )}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleResumeChange}
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
        />

        <Button
          size="lg"
          variant="outline"
          className="h-auto py-6 flex-col gap-2"
          onClick={() => navigate("/jobs")}
        >
          <Briefcase className="h-6 w-6" />
          <span>Explore New Jobs</span>
        </Button>

        <Button
          size="lg"
          variant="secondary"
          className="h-auto py-6 flex-col gap-2"
          onClick={() => navigate("/cv-tuner")}
        >
          <FileTextIcon className="h-6 w-6" />
          <span>Enhance Resume (CV Tuner)</span>
        </Button>
      </div>
    </div>
  );
};

export default Dashboard;
