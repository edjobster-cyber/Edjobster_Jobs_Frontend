import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarIcon, ClockIcon, VideoIcon, PhoneIcon, MapPinIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { format, formatDistanceToNow, parseISO } from "date-fns";
import api from "@/api/axios";

interface Interview {
  id: string;
  job_title: string;
  company_name: string;
  interview_type: string;
  status: keyof typeof statusConfig;
  scheduled_date: string;
  scheduled_time: string;
  duration: number;
  location?: string;
  meeting_link?: string;
  notes?: string;
  interviewer_name?: string;
  interviewer_email?: string;
}

interface StatusConfig {
  [key: string]: {
    label: string;
    color: string;
  };
}

const statusConfig: StatusConfig = {
  scheduled: { label: "Scheduled", color: "bg-blue-500" },
  completed: { label: "Completed", color: "bg-green-500" },
  cancelled: { label: "Cancelled", color: "bg-red-500" },
  rescheduled: { label: "Rescheduled", color: "bg-yellow-500" },
};

const Interviews = () => {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchInterviews();
  }, []);

  const handleUnauthorized = async () => {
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

  const fetchInterviews = async () => {
    try {
      setLoading(true);
      
      const fetchWithToken = async () => {
        // Replace with your actual API endpoint for interviews
        const response = await api.get("candidate/candidate-interview-status/");
        return response?.data?.data || [];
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
      // Map the API response to Interview interface
      const mapped: Interview[] = items.map((item: any) => {
        const basicInfo = item?.interview?.dynamic_interview_data?.basic_info || {};
        const schedule = item?.interview?.dynamic_interview_data?.schedule || {};
        const interviewer = item?.interview?.dynamic_interview_data?.interviewers?.interviewers?.[0] || {};
        
        return {
          id: String(item?.id ?? ""),
          job_title: basicInfo.interview_title || basicInfo.job?.name || "Interview",
          company_name: item?.company?.name || "",
          interview_type: basicInfo.interview_type || "Online",
          status: (item?.status?.toLowerCase()) as keyof typeof statusConfig,
          scheduled_date: schedule.date || new Date().toISOString(),
          scheduled_time: schedule.time || "",
          duration: 30, // Default duration since it's not in the sample
          location: basicInfo.interview_location?.name ,
          meeting_link: basicInfo.interview_link || item?.meeting_link,
          notes: item?.dynamic_interview_data?.additional_information?.notes_for_candidate_public || "",
          interviewer_name: interviewer.name,
          interviewer_email: interviewer.email,
        };
      });
      
      setInterviews(mapped);
    } catch (error: any) {
      console.error('Error in fetchInterviews:', error);
      if (error.response?.status === 401) {
        // Already handled in the inner try-catch
      } else {
        toast.error(error.response?.data?.message || 'Failed to load interviews');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleJoinMeeting = (meetingLink: string) => {
    if (meetingLink) {
      window.open(meetingLink, '_blank');
    } else {
      toast.error('No meeting link available');
    }
  };

  const handleReschedule = (interviewId: string) => {
    // Implement reschedule logic
    toast.info('Reschedule functionality coming soon');
  };

  const handleCancel = async (interviewId: string) => {
    try {
      setUpdating(prev => ({ ...prev, [interviewId]: true }));
      // Replace with your actual API endpoint for cancelling interviews
      await api.patch(`/interviews/${interviewId}/cancel/`);
      setInterviews(prev => 
        prev.map(int => 
          int.id === interviewId 
            ? { ...int, status: 'cancelled' as const } 
            : int
        )
      );
      toast.success("Interview cancelled successfully");
    } catch (error: any) {
      if (error.response?.status === 401) {
        handleUnauthorized();
      } else {
        toast.error(error.response?.data?.message || 'Failed to cancel interview');
      }
    } finally {
      setUpdating(prev => ({ ...prev, [interviewId]: false }));
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const formatInterviewDate = (dateString: string, timeString: string) => {
    try {
      const [hours, minutes] = timeString.split(':').map(Number);
      const date = new Date(dateString);
      date.setHours(hours, minutes);
      return format(date, "MMM d, yyyy 'at' h:mm a");
    } catch (e) {
      return "Date not specified";
    }
  };

  const getInterviewIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'video':
        return <VideoIcon className="h-5 w-5" />;
      case 'phone':
        return <PhoneIcon className="h-5 w-5" />;
      default:
        return <MapPinIcon className="h-5 w-5" />;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">My Interviews</h1>
        <p className="text-muted-foreground">View and manage your upcoming interviews</p>
      </div>

      {interviews.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No upcoming interviews</p>
            <p className="text-sm text-muted-foreground mb-4">
              Check back later or view your applications for updates.
            </p>
            <Button onClick={() => navigate("/applications")}>View Applications</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {interviews.map((interview) => {
            const status = statusConfig[interview.status] || statusConfig.scheduled;
            const interviewDateTime = formatInterviewDate(interview.scheduled_date, interview.scheduled_time);
            
            return (
              <Card key={interview.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className={`h-12 w-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      interview.status === 'completed' ? 'bg-green-100' : 
                      interview.status === 'cancelled' ? 'bg-gray-100' : 'bg-blue-100'
                    }`}>
                      {getInterviewIcon(interview.interview_type)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                        <h3 className="font-semibold text-lg">{interview.job_title}</h3>
                        <Badge className={status.color}>{status.label}</Badge>
                      </div>
                      
                      <p className="text-muted-foreground mb-3">{interview.company_name}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                        <div className="flex items-center text-sm">
                          <CalendarIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                          <span>{interviewDateTime}</span>
                        </div>
                        <div className="flex items-center text-sm">
                          <ClockIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                          <span>{interview.duration} minutes</span>
                        </div>
                        <div className="flex items-center text-sm">
                          {getInterviewIcon(interview.interview_type)}
                          <span className="ml-2 capitalize">{interview.location}</span>
                        </div>
                      </div>

                      {interview.interviewer_name && (
                        <div className="text-sm text-muted-foreground mb-3">
                          <span className="font-medium">Interviewer: </span>
                          {interview.interviewer_name}
                          {interview.interviewer_email && ` (${interview.interviewer_email})`}
                        </div>
                      )}

                      {interview.notes && (
                        <div className="bg-muted/50 p-3 rounded-md mb-3">
                          <p className="text-sm text-muted-foreground">{interview.notes}</p>
                        </div>
                      )}
                      
                      <div className="flex flex-wrap gap-2 mt-4">
                        {interview.meeting_link && interview.status === 'scheduled' && (
                          <Button 
                            size="sm" 
                            onClick={() => handleJoinMeeting(interview.meeting_link!)}
                            className="gap-2"
                          >
                            <VideoIcon className="h-4 w-4" />
                            Join Meeting
                          </Button>
                        )}
                        
                        {/* {interview.status === 'scheduled' && (
                          <>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleReschedule(interview.id)}
                              disabled={updating[interview.id]}
                            >
                              {updating[interview.id] ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                "Reschedule"
                              )}
                            </Button>
                            
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleCancel(interview.id)}
                              disabled={updating[interview.id]}
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              {updating[interview.id] ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                "Cancel"
                              )}
                            </Button>
                          </>
                        )} */}
                      </div>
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

export default Interviews;
