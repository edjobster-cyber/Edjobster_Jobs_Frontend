import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, ChevronLeft, ChevronRight, Send, CheckCircle2 } from "lucide-react";
import api from "@/api/axios";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CandidateDetailsStep } from "@/components/application/CandidateDetailsStep";
import { ScreeningQuestionsStep } from "@/components/application/ScreeningQuestionsStep";
import { PreviewSubmitStep } from "@/components/application/PreviewSubmitStep";
import { Card } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useLocation, useParams, useNavigate, useSearchParams } from "react-router-dom";
import { isPostalCode } from "validator";
import { getPostalLocale } from "@/utils/postal";
import ReCAPTCHA from "react-google-recaptcha";

const JobApplication = () => {
  const { id, webform_id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const urlParams = Object.fromEntries(searchParams.entries());

  // Get state from location or initialize empty object
  const {
    companyName = '',
    jobTitle = '',
    assessment_id = null
  } = location.state || {};

  // Log to debug
  // console.log('Location state:', location.state);
  // console.log('Assessment ID:', assessment_id);
  const [currentStep, setCurrentStep] = useState(1);
  const [candidateData, setCandidateData] = useState<any>({});
  const [resumeExtractdata, setResumeExtractdata] = useState<any>(null);
  const [answers, setAnswers] = useState<any>({});
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [webform, setwebform] = useState<any>({});
  const [screeningQuestions, setScreeningQuestions] = useState<any>([]);
  const [attachments, setAttachments] = useState({
    resume: null as File | null,
    coverLetter: null as File | null,
    certificate: null as File | null,
  });
  console.log(resumeExtractdata);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const captchaRef = useRef(null);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined;
  const recaptchaRef = useRef<ReCAPTCHA | null>(null);
  const effectiveSiteKey = (recaptchaSiteKey && String(recaptchaSiteKey).trim());

  // Assessment ID is now properly logged above
  const steps = [
    { number: 1, title: "Candidate Details" },
    { number: 2, title: "Screening Questions" },
    { number: 3, title: "Preview & Submit" },
  ];

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  useEffect(() => {
    api
      .get(`settings/webform/?id=${webform_id}`)
      .then((res) => setwebform(res.data))
      .catch((err) => console.error("Error fetching jobs:", err));
    api
      .get(`jobs/assesment-career/${assessment_id}/`)
      .then((res) => setScreeningQuestions(res.data))
      .catch((err) => console.error("Error fetching jobs:", err));
  }, []);

  const validateCandidateDetails = (): boolean => {
    const newErrors: { [key: string]: string } = {};
    const updates: Array<{ section: string; field: string; value: any }> = [];
    let isValid = true;

    // Validate form fields
    webform.data.form.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.required) {
          const value = candidateData[section.name]?.[field.name];
          if (!value || (Array.isArray(value) && value.length === 0)) {
            newErrors[`${section.name}.${field.name}`] = `${field.label} is required`;
            isValid = false;
          }
          if (['country', 'state', 'city'].includes(field.name)) {
            if (!value?.id && !value?.name) {
              newErrors[`${section.name}.${field.name}`] = `${field.label} is required`;
              isValid = false;
            }
          }
          // Postal code validation using validator.js, locale derived from selected country
          if (field.name === 'pincode' && value) {
            const normalized = String(value).trim();
            // Persist normalized value so UI reflects changes
            if (normalized !== value) {
              updates.push({ section: section.name, field: field.name, value: normalized });
            }
            const locale = getPostalLocale(candidateData["Address"]?.country);
            if (!isPostalCode(normalized, locale)) {
              newErrors[`${section.name}.${field.name}`] = 'Enter a valid postal code';
              isValid = false;
            }
          }
        }
      });
    });

    // Validate terms acceptance
    if (!candidateData.termsAccepted) {
      newErrors.termsAccepted = "You must accept the terms and conditions to continue";
      isValid = false;
    }

    setErrors(newErrors);

    // Update normalized values if needed
    if (updates.length > 0) {
      setCandidateData((prev: any) => {
        const next = { ...prev };
        updates.forEach(({ section, field, value }) => {
          next[section] = { ...(next[section] || {}), [field]: value };
        });
        return next;
      });
    }

    // Scroll to first error if any
    if (!isValid) {
      setTimeout(() => {
        const firstErrorEl = document.querySelector('[data-has-error="true"]') as HTMLElement | null;
        if (firstErrorEl) {
          firstErrorEl.scrollIntoView({ behavior: "smooth", block: "center" });
          const focusable = firstErrorEl.querySelector(
            'input, textarea, select, button, [role="combobox"], [role="radiogroup"], [tabindex]:not([tabindex="-1"])'
          ) as HTMLElement | null;
          (focusable || firstErrorEl).focus?.();
        } else if (newErrors.termsAccepted) {
          // If the only error is terms acceptance, scroll to terms checkbox
          const termsEl = document.getElementById('terms');
          termsEl?.scrollIntoView({ behavior: "smooth", block: "center" });
          termsEl?.focus();
        }
      }, 0);
    }

    return isValid;
  };

  const validateScreeningQuestions = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    const answeredQuestions =
      answers?.[0]?.data?.questions || [];

    screeningQuestions?.data?.questions?.forEach((question: any) => {
      const found = answeredQuestions.find((q: any) => q.id === question.id);
      const candidateAnswer = found?.candidateAnswer;

      // Required check (existing behavior)
      if (question.required) {
        if (
          !candidateAnswer ||
          (Array.isArray(candidateAnswer) && candidateAnswer.length === 0) ||
          (question.type === "OPEN_ENDED" && typeof candidateAnswer === "string" && candidateAnswer.trim().length === 0)
        ) {
          newErrors[question.id] = "This question is required";
          return; // Skip further checks for this question
        }
      }

      // Minimum length rule for OPEN_ENDED (applies when user entered something)
      if (question.type === "OPEN_ENDED") {
        const text = typeof candidateAnswer === "string" ? candidateAnswer : "";
        const len = text.trim().length;
        if (len > 0 && len < 50) {
          newErrors[question.id] = "Please enter at least 50 characters.";
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (validateCandidateDetails()) {
        if (!attachments.resume) {
          setErrors((prev) => ({ ...prev, resume: "Resume is required" }));
          toast({
            title: "Validation Error",
            description: "Please upload your resume to continue",
            variant: "destructive",
          });
          return;
        }
        setCurrentStep(2);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        toast({
          title: "Validation Error",
          description: "Please fill in all required fields",
          variant: "destructive",
        });
        // Scroll to first error after errors state updates
        setTimeout(() => {
          const firstErrorEl = document.querySelector('[data-has-error="true"]') as HTMLElement | null;
          if (firstErrorEl) {
            firstErrorEl.scrollIntoView({ behavior: "smooth", block: "center" });
            const focusable = firstErrorEl.querySelector(
              'input, textarea, select, button, [role="combobox"], [role="radiogroup"], [tabindex]:not([tabindex="-1"])'
            ) as HTMLElement | null;
            (focusable || firstErrorEl).focus?.();
          }
        }, 0);
      }
    } else if (currentStep === 2) {
      if (validateScreeningQuestions()) {
        setCurrentStep(3);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        toast({
          title: "Validation Error",
          description: "Please answer all required questions",
          variant: "destructive",
        });
        // Scroll to first error after errors state updates
        setTimeout(() => {
          const firstErrorEl = document.querySelector('[data-has-error="true"]') as HTMLElement | null;
          if (firstErrorEl) {
            firstErrorEl.scrollIntoView({ behavior: "smooth", block: "center" });
            const focusable = firstErrorEl.querySelector(
              'input, textarea, select, button, [role="combobox"], [role="radiogroup"], [tabindex]:not([tabindex="-1"])'
            ) as HTMLElement | null;
            (focusable || firstErrorEl).focus?.();
          }
        }, 0);
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setErrors({});
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      // Preserve search when going back to job details
      const url = new URL(window.location.href);
      const search = url.searchParams.get("search") || (location.state as any)?.search || "";
      const suffix = search ? `?search=${encodeURIComponent(search)}` : "";
      navigate(`/jobs/${id}${suffix}`, { state: { search } });
    }
  };
  console.log(urlParams)
  const handleSubmit = async () => {
    if (!captchaToken) {
      toast({
        title: "Validation Error",
        description: "Please complete the CAPTCHA before submitting",
        variant: "destructive",
      });
      return;
    }

    // Get the files from the form data
    const resumeFile = attachments.resume; // Assuming resume is stored in candidateData
    const coverLetterFile = attachments.coverLetter; // Assuming cover letter is stored in candidateData
    const certificateFile = attachments.certificate; // Assuming certificate is stored in candidateData

    if (!resumeFile) {
      setErrors((prev) => ({ ...prev, resume: "Resume is required" }));
      toast({
        title: "Validation Error",
        description: "Please upload your resume before submitting",
        variant: "destructive",
      });
      setCurrentStep(1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const loadingToast = toast({
      title: "Submitting Application...",
      description: "Please wait while we process your application.",
      duration: 0, // Keep toast open until manually closed
    });

    // Create FormData for file uploads
    const formData = new FormData();

    // Add files to FormData if they exist
    if (resumeFile) formData.append('resume', resumeFile);
    if (coverLetterFile) formData.append('cover_letter', coverLetterFile);
    if (certificateFile) formData.append('certificate', certificateFile);

    // Add other data as JSON strings
    formData.append('webform_candidate_data', JSON.stringify(candidateData));
    formData.append('resume_data', resumeExtractdata);
    formData.append('assessment_data', JSON.stringify(answers));
    formData.append('job', id || '');
    formData.append('recaptcha_token', captchaToken);
    formData.append('source', urlParams?.platform || "career site");
    formData.append('pipeline_stage_status', "Associated");
    formData.append('pipeline_stage', "Screening");

    // Make the API call with proper headers for file upload
    const accessToken = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

    api({
      method: 'post',
      url: 'candidate/careersite-create-candidates/',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(accessToken && { 'Authorization': `Bearer ${accessToken}` })
      },
    })
      .then((response) => {
        // Dismiss loading toast
        // toast.dismiss(loadingToast);

        // Only proceed on explicit HTTP success codes we expect
        const ok = response && (response.status === 200 || response.status === 201);

        if (!ok) {
          toast({
            title: "Error",
            description: "Submission was not accepted. Please try again.",
            variant: "destructive",
          });
          return;
        }

        // Show success popup
        setShowSuccessPopup(true);
      })
      .catch((error) => {
        // Dismiss loading toast
        toast.dismiss(loadingToast);

        // Show error toast with details
        console.error("API Error:", error);

        let errorMessage = "Failed to submit application. Please try again.";
        if (error.response) {
          // The request was made and the server responded with a status code
          // that falls out of the range of 2xx
          const { data, status } = error.response;
          console.error("Error response:", { status, data });

          if (data.detail) {
            errorMessage = data.detail;
          } else if (typeof data === 'object') {
            // Handle field-specific errors
            const fieldErrors = Object.entries(data)
              .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
              .join('\n');
            if (fieldErrors) errorMessage = fieldErrors;
          }
        } else if (error.request) {
          // The request was made but no response was received
          console.error("No response received:", error.request);
          errorMessage = "No response from server. Please check your connection and try again.";
        }

        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      })
  };

  const handleFileUpload = (type: keyof typeof attachments, file: File | null) => {
    setAttachments((prev) => ({
      ...prev,
      [type]: file,
    }));
  };

  const handleResumeExtract = (extracted: any) => {
    setResumeExtractdata(extracted);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-background border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setLeaveConfirmOpen(true);
              }}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex-1 min-w-0">
              <h1 className="font-semibold text-base md:text-lg truncate">{jobTitle || 'Job Title'}</h1>
              <p className="text-sm text-muted-foreground truncate">{companyName || 'Company Name'}</p>
            </div>
          </div>
        </div>

        <hr className="border-b" />
        {/* Step Indicator */}
        <div className="bg-background border-b sticky top-16 z-40">
          <div className="container mx-auto px-4 py-6">
            <div className="max-w-5xl mx-auto">
              <div className="flex items-center justify-between">
                {steps.map((step, index) => (
                  <div key={step.number} className="flex items-center flex-1 relative">
                    <div className="flex flex-col items-center gap-2 flex-1 z-10">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-2 font-semibold transition-all ${currentStep === step.number
                          ? "border-primary bg-primary text-primary-foreground"
                          : currentStep > step.number
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground"
                          }`}
                      >
                        {step.number}
                      </div>
                      <p
                        className={`font-semibold text-xs md:text-sm text-center ${currentStep >= step.number
                          ? "text-foreground"
                          : "text-muted-foreground"
                          }`}
                      >
                        {step.title}
                      </p>
                    </div>

                    {/* connector line */}
                    {index < steps.length - 1 && (
                      <div className="absolute top-5 left-1/2 right-[-50%] md:right-[-50%] h-0.5">
                        <div
                          className={`h-full w-full ${currentStep > step.number ? "bg-primary" : "bg-border"
                            }`}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        {/* <StepIndicator currentStep={currentStep} steps={steps} /> */}

        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-5xl mx-auto">
            {currentStep === 1 && (
              <CandidateDetailsStep
                sections={webform}
                data={candidateData}
                onChange={setCandidateData}
                errors={errors}
                onFileUpload={handleFileUpload}
                attachments={attachments}
                onErrorUpdate={(newErrors) => setErrors(newErrors)}
                resumeExtractdata={resumeExtractdata}
                jobId={id}
                onResumeExtractDataChange={handleResumeExtract}
              />
            )}

            {currentStep === 2 && (
              <ScreeningQuestionsStep
                questions={screeningQuestions}
                answers={answers}
                onChange={setAnswers}
                errors={errors}
                onErrorUpdate={setErrors}
              />
            )}

            {currentStep === 3 && (
              <PreviewSubmitStep
                sections={webform}
                candidateData={candidateData}
                attachments={attachments}
                questions={screeningQuestions}
                answers={answers}
                onEdit={(step) => {
                  setCurrentStep(step);
                  setErrors({});
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            )}
          </Card>
        </div>

        {/* Navigation Buttons */}
        <div className="flex flex-col justify-end items-end pt-6 border-t border-border gap-3">
          {currentStep === 3 && (
            <ReCAPTCHA
              sitekey={effectiveSiteKey}
              onChange={(token) => setCaptchaToken(token)}
              onExpired={() => setCaptchaToken(null)}
            />
          )}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                if (currentStep === 1) {
                  setLeaveConfirmOpen(true);
                } else {
                  setCaptchaToken(null)
                  handleBack();
                }
              }}
              className="gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </Button>



            {/* Support Section */}
            {/* <div className="text-center text-sm text-muted-foreground mt-4 pb-4">
            Facing issues while applying for this job?{" "}
            <a href="mailto:info@edjobster.com" className="text-primary hover:underline">
              Email us at: info@edjobster.com
            </a>
          </div> */}

            {/* Footer */}
            {/* <div className="flex items-center justify-center gap-2 py-4 border-t">
            <span className="text-sm text-muted-foreground">Powered by</span>
            <img src={logoImage} alt="Edjobster" className="h-6" />
          </div> */}

            {currentStep < 3 ? (
              <Button onClick={handleNext} className="gap-2">
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <>

                <Button onClick={handleSubmit} className="gap-2" disabled={!captchaToken}>
                  Submit Application
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>
        <AlertDialog open={leaveConfirmOpen} onOpenChange={setLeaveConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Leave this application?</AlertDialogTitle>
              <AlertDialogDescription>
                Going back will take you to the job details page. Your data will be lost.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Stay</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setLeaveConfirmOpen(false);
                  handleBack();
                }}
              >
                Leave
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {/* Support Section */}
        <div className="text-center text-sm text-muted-foreground mt-4 pb-4">
          Facing issues while applying for this job?{" "}
          <a href="mailto:info@edjobster.com" className="text-primary hover:underline">
            Email us at: info@edjobster.com
          </a>
        </div>
      </main>

      {/* Success Popup */}
      <Dialog open={showSuccessPopup} onOpenChange={(isOpen) => {
        if (!isOpen) {
          navigate(`/jobs/${id}`, { replace: true });
        }
        setShowSuccessPopup(isOpen);
      }}>
        <DialogContent className="sm:max-w-[425px] text-center">
          <div className="mx-auto flex flex-col items-center justify-center">
            <div className="rounded-full bg-green-100 p-3 mb-4">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-gray-900">Application Submitted!</DialogTitle>
              <DialogDescription className="mt-2 text-gray-600">
                Your application has been successfully submitted.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-6">
              <Button
                onClick={() => {
                  setShowSuccessPopup(false);
                  navigate(`/`, { replace: true });
                }}
                className="px-6"
              >
                Go to Home
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default JobApplication;
