import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPinIcon, BriefcaseIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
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

interface StatusConfig {
  [key: string]: {
    label: string;
    color: string;
    icon: string;
  };
}

const statusConfig: StatusConfig = {
  submitted: { label: "Submitted", color: "bg-gray-500", icon: "⚪" },
  screening: { label: "In Progress", color: "bg-blue-500", icon: "🔵" },
  interview_scheduled: { label: "Interview Scheduled", color: "bg-green-500", icon: "📅" },
  offer: { label: "Offer Received", color: "bg-green-600", icon: "🎉" },
  rejected: { label: "Rejected", color: "bg-red-500", icon: "❌" },
  withdrawn: { label: "Withdrawn", color: "bg-gray-400", icon: "⬅️" },
};

const Applications = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleUnauthorized = async () => {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      window.dispatchEvent(new Event('app:logout'));
      return false;
    }

    try {
      // Try to refresh the token
      const refreshResponse = await api.post('auth/token/refresh/', {
        refresh: refreshToken
      });
      
      const newAccessToken = refreshResponse.data.access;
      localStorage.setItem('access_token', newAccessToken);
      return true;
    } catch (error) {
      // If refresh fails, log out
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      window.dispatchEvent(new Event('app:logout'));
      return false;
    }
  };

  const fetchApplications = async () => {
    try {
      setLoading(true);
      
      const fetchWithToken = async () => {
        const response = await api.get("candidate/candidate-list/");
        return response?.data || [];
      };

      let items: any[] = [];
      try {
        // First attempt with current token
        items = await fetchWithToken();
      } catch (error: any) {
        // If unauthorized, try to refresh token and retry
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
    
      // Map the items to Application[] (supports array or { data: [] } shapes)
      const list: any[] = Array.isArray(items)
        ? items
        : (Array.isArray((items as any)?.data) ? (items as any).data : []);

      const mapped: Application[] = list.map((item: any) => {
        const d = item?.dynamic_job_data || {};
        const createJob = d["Create Job"] || {};
        const address = d["Address Information"] || {};
        const locName = address?.location?.name;
        const cityName = address?.city?.name;
        const stateName = address?.state?.name;
        const location = [locName, cityName, stateName].filter(Boolean).join(", ");

        return {
          id: String(item?.id ?? ""),
          job_title: createJob?.title || item?.title || "",
          company_name: item?.company_name || createJob?.owner?.name || "",
          job_type: createJob?.type || "",
          location,
          status: ("submitted" as keyof typeof statusConfig),
          applied_at: item?.created || new Date().toISOString(),
          last_updated: item?.updated || item?.created || new Date().toISOString(),
        };
      });
      
      setApplications(mapped);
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

  const handleWithdraw = async (applicationId: string) => {
    try {
      setUpdating(prev => ({ ...prev, [applicationId]: true }));
      await api.patch(`/applications/${applicationId}/withdraw/`);
      setApplications(prev => 
        prev.map(app => 
          app.id === applicationId 
            ? { ...app, status: 'withdrawn' as const } 
            : app
        )
      );
      toast.success("Application withdrawn successfully");
    } catch (error: any) {
      if (error.response?.status === 401) {
        handleUnauthorized();
      } else {
        toast.error(error.response?.data?.message || 'Failed to withdraw application');
      }
    } finally {
      setUpdating(prev => ({ ...prev, [applicationId]: false }));
    }
  };

  // const handleUnauthorized = () => {
  //   localStorage.removeItem('access_token');
  //   localStorage.removeItem('user');
  //   navigate('/auth?redirect=/applications');
  //   toast.error('Please sign in again');
  // };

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
        <h1 className="text-3xl font-bold mb-2">My Applications</h1>
        <p className="text-muted-foreground">Track your application status</p>
      </div>

      {applications.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No applications yet</p>
            <Button onClick={() => navigate("/jobs")}>Find Jobs</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {applications?.map((app) => {
            const status = statusConfig[app.status] || statusConfig.submitted;
            return (
              <Card key={app.id}>
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <BriefcaseIcon className="h-6 w-6" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg mb-1">{app.job_title}</h3>
                      <p className="text-muted-foreground mb-2">{app.company_name}</p>
                      
                      <div className="flex flex-wrap gap-2 mb-3">
                        <Badge variant="secondary">{app.job_type}</Badge>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <MapPinIcon className="h-3 w-3 mr-1" />
                          {app.location}
                        </div>
                      </div>
                      
                      {/* <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{status.icon}</span>
                        <Badge className={status.color}>{status.label}</Badge>
                      </div> */}
                      
                      <p className="text-xs text-muted-foreground">
                        Applied {formatDistanceToNow(new Date(app?.applied_at))} ago • 
                        Last updated {formatDistanceToNow(new Date(app?.last_updated))} ago
                      </p>
                    </div>
                    
                    <div className="flex gap-2 mt-4 sm:mt-0 sm:flex-col sm:gap-2">
                      <Button 
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/jobs/${app.id}`)}
                        className="w-full sm:w-auto"
                      >
                        View Details
                      </Button>
                      {app.status !== "withdrawn" && app.status !== "rejected" && (
                        <Button 
                          variant="ghost"
                          size="sm"
                          onClick={() => handleWithdraw(app.id)}
                          disabled={updating[app.id]}
                          className="w-full sm:w-auto"
                        >
                          {updating[app.id] ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Withdraw"
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Applications;