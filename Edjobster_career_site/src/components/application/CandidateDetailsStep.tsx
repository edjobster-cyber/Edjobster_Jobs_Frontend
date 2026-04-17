import { useEffect, useState } from "react";
// import { FormSection, FormData } from "@/types/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormFieldRenderer } from "./FormFieldRenderer";
import { Button } from "@/components/ui/button";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Upload,
  X,
  Plus,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@radix-ui/react-collapsible";
import api from "@/api/axios";
import { currencies } from "currency-formatter";

interface CandidateDetailsStepProps {
  sections: FormSection[];
  data: FormData;
  onChange: (data: FormData) => void;
  errors: { [key: string]: string };
  onFileUpload: (type: string, file: File | null) => void;
  onErrorUpdate: (errors: { [key: string]: string }) => void;
  attachments: {
    resume: File | null;
    coverLetter: File | null;
    certificate: File | null;
  };
  resumeExtractdata?: string;
  jobId?: string;
  onResumeExtractDataChange?: (data: string) => void;
}

export const CandidateDetailsStep = ({
  sections,
  data,
  onChange,
  errors,
  onFileUpload,
  onErrorUpdate,
  attachments,
  jobId,
  resumeExtractdata,
  onResumeExtractDataChange = () => { },
}: CandidateDetailsStepProps) => {
  const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({
    "Personal Details": true,
    "Professional Details": true,
    "Address": true,
    "Skills": true,
    "Education": true,
    "Experience": true,
    "Attachments": true,

  });
  const [parsing, setParsing] = useState(false);
  const [showResumeDropdown, setShowResumeDropdown] = useState(false);
  const [education, setEducation] = useState([{ id: Date.now() }]);
  const [experience, setExperience] = useState([{ id: Date.now() + 1 }]);
  const { toast } = useToast();
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [skills, setSkills] = useState([]);
  const [subjectSpecializations, setSubjectSpecializations] = useState([]);
  const [degrees, setDegrees] = useState([]);
  const { resume, coverLetter, certificate } = attachments;
  const [loading, setLoading] = useState(false);
  const [resumeList, setResumeList] = useState([]);

  const fetchExistingResumes = async () => {
    try {
      const res = await api.get("candidate/candidate-resume/");
      setResumeList(res.data.data || []);
    } catch (err) {
      console.error("Error fetching resumes", err);
    }
  };

  useEffect(() => {
    // Fetch countries and other static data
    api
      .get(`common/countires/`)
      .then((res) => setCountries(res.data.countries))
      .catch((err) => console.error("Error fetching jobs:", err));
    if (data?.["Address"]?.country) {
      api
        .get(`common/states/?id=${data?.["Address"]?.country.id}`)
        .then((res) => setStates(res.data.states))
        .catch((err) => console.error("Error fetching states:", err));
    }
    if (data?.["Address"]?.state) {
      api
        .get(`common/cities/?id=${data?.["Address"]?.state.id}`)
        .then((res) => setCities(res.data.cities))
        .catch((err) => console.error("Error fetching cities:", err));
    }
    // api
    //   .get(`settings/DesignationCareer/`)
    //   .then((res) => setDesignations(res.data.designations))
    //   .catch((err) => console.error("Error fetching jobs:", err));

    // api
    //   .get(`candidate/skill/`)
    //   .then((res) => setSkills(res.data.skills))
    //   .catch((err) => console.error("Error fetching jobs:", err));
    api
      .get(`candidate/subject-specialization/`)
      .then((res) => setSubjectSpecializations(res.data.data))
      .catch((err) => console.error("Error fetching jobs:", err));

    api
      .get(`settings/DegreeCareer/`)
      .then((res) => setDegrees(res.data.data))
      .catch((err) => console.error("Error fetching jobs:", err));
  }, []);

  // Show loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading candidate details...</span>
      </div>
    );
  }

  // Auto-scroll is handled by the parent (JobApplication) on Next click.


  // 🔹 Handle field change
  // const handleFieldChange = (sectionName: string, fieldName: string, value: any) => {
  // if (fieldName === "country") {
  //   api
  //     .get(`common/states/?id=${value.id}`)
  //     .then((res) => setStates(res.data.states))
  //     .catch((err) => console.error("Error fetching jobs:", err));
  // }
  // if (fieldName === "state") {
  //   api
  //     .get(`common/cities/?id=${value.id}`)
  //     .then((res) => setCities(res.data.cities))
  //     .catch((err) => console.error("Error fetching jobs:", err));
  // }
  // onChange({
  //   ...data,
  //   [sectionName]: {
  //     ...data[sectionName],
  //     [fieldName]: value,
  //   },
  // });
  // };
  const handleFieldChange = (
    sectionName: string,
    fieldName: string,
    value: any,
    index?: number
  ) => {
    // Clear error for the field being changed
    const errorKey = index !== undefined
      ? `${sectionName}[${index}].${fieldName}`
      : `${sectionName}.${fieldName}`;

    if (errors[errorKey]) {
      const newErrors = { ...errors };
      delete newErrors[errorKey];
      onErrorUpdate(newErrors);
    }

    // Check if date_of_birth is being updated
    if (fieldName === 'date_of_birth') {
      const calculatedAge = calculateAge(value);
      if (calculatedAge !== null) {
        // Update both date_of_birth and age fields
        if (index !== undefined) {
          // For array-based sections
          const updatedList = [...(data[sectionName] || [])];
          updatedList[index!] = {
            ...(updatedList[index!] || {}),
            [fieldName]: value,
            age: calculatedAge.toString()
          };

          onChange({
            ...data,
            [sectionName]: updatedList,
          });
          return;
        } else {
          // For normal sections
          onChange({
            ...data,
            [sectionName]: {
              ...data[sectionName],
              [fieldName]: value,
              age: calculatedAge.toString()
            },
          });
          return;
        }
      }
    }

    if (fieldName === "country") {
      api
        .get(`common/states/?id=${value.id}`)
        .then((res) => setStates(res.data.states))
        .catch((err) => console.error("Error fetching states:", err));
    }

    if (fieldName === "state") {
      api
        .get(`common/cities/?id=${value.id}`)
        .then((res) => setCities(res.data.cities))
        .catch((err) => console.error("Error fetching cities:", err));
    }
    // If it's an array-based section (Education or Experience)
    if (sectionName === "Education" || sectionName === "Experience") {
      const updatedList = [...(data[sectionName] || [])];
      updatedList[index!] = {
        ...(updatedList[index!] || {}),
        [fieldName]: value,
      };

      onChange({
        ...data,
        [sectionName]: updatedList,
      });
    } else {
      // For normal sections
      onChange({
        ...data,
        [sectionName]: {
          ...data[sectionName],
          [fieldName]: value,
        },
      });
    }
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "coverLetter" | "certificate"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.match(/\.(pdf|docx?)$/i)) {
      alert("Please upload a PDF or DOC/DOCX file");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5MB limit");
      e.target.value = "";
      return;
    }

    if (type === "coverLetter") onFileUpload("coverLetter", file);
    else onFileUpload("certificate", file);
  };

  const removeFile = (type: "coverLetter" | "certificate") => {
    if (type === "coverLetter") onFileUpload("coverLetter", null);
    else onFileUpload("certificate", null);
  };


  // 🔹 Toggle section
  const toggleSection = (sectionName: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionName]: !prev[sectionName],
    }));
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 🔹 Validate file type - Only PDF allowed
    if (!file.name.toLowerCase().endsWith('.pdf') || file.type !== 'application/pdf') {
      toast({
        title: "Invalid file format",
        description: "Please upload a PDF file only",
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }

    try {
      setParsing(true);

      // Notify parent component about the file upload
      onFileUpload("resume", file);
      // Clear any resume error shown from parent
      if (errors?.resume) {
        const newErrors = { ...errors } as any;
        delete newErrors.resume;
        onErrorUpdate(newErrors);
      }

      // 🔹 Create FormData and append the file
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("job", jobId);

      // 🔹 Upload file to API
      const apiBase = (import.meta as any).env?.VITE_APP_API_BASE_URL?.replace(/\/$/, "") || "";
      const response = await fetch(`${apiBase}/candidate/generate-extract/`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Split by new SSE message
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          const lines = part.split("\n");
          const eventType = lines.find(l => l.startsWith("event:"))?.replace("event: ", "");
          const dataLine = lines.find(l => l.startsWith("data:"))?.replace("data: ", "");

          if (!dataLine) continue;

          try {
            const resumeData = JSON.parse(dataLine);

            if (eventType === "progress") {
              // console.log(`Progress: ${resumeData.percent}% - ${resumeData.message}`);
            } else if (eventType === "result") {
              // console.log("Final Result:", resumeData);
              const newResumeData = JSON.stringify(resumeData);
              onResumeExtractDataChange?.(newResumeData);
              autoFillForm(sections.data, resumeData, data);
            }
          } catch (error) {
            console.error("Error parsing resume data:", error);
          }
        }
      }

      toast({
        title: "Resume uploaded successfully",
        description: "Resume data extracted successfully.",
      });
    } catch (error: any) {
      console.error("Resume upload failed:", error);
      toast({
        title: "Upload failed",
        description: error.message || "Something went wrong while uploading the resume.",
        variant: "destructive",
      });
      // Notify parent component about the upload failure
      onFileUpload("resume", null);
    } finally {
      setParsing(false);
      e.target.value = ""; // Reset file input
    }
  };

  const calculateAge = (dob: string): number | null => {
    if (!dob) return null;

    const today = new Date();
    const birthDate = new Date(dob);

    // Check if the date is valid
    if (isNaN(birthDate.getTime())) {
      console.error('Invalid date of birth:', dob);
      return null;
    }

    let age = today.getFullYear() - birthDate.getFullYear();
    const month = today.getMonth() - birthDate.getMonth();

    if (month < 0 || (month === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    return age >= 0 ? age : null; // Return null for future dates
  };

  const autoFillForm = (fieldsData, resumeData, data) => {
    let newData = { ...data };
    fieldsData?.form?.map((section) => {
      section?.fields?.map((field) => {
        const fieldName = field.name;
        let value = "";
        switch (fieldName) {
          case "first_name":
            value = resumeData?.Name?.FirstName || "";
            break;
          case "middle_name":
            value = resumeData?.Name?.MiddleName || "";
            break;
          case "last_name":
            value = resumeData?.Name?.LastName || "";
            break;
          case "email":
            value = resumeData?.Email?.[0]?.EmailAddress || "";
            break;
          case "alternate_email":
            value = resumeData?.Email?.[1]?.EmailAddress || "";
            break;
          case "mobile": {
            const raw = resumeData?.PhoneNumber?.[0]?.FormattedNumber || "";
            const match = String(raw).match(/^\+(\d{1,3})\s*(.*)$/);
            const parsedCode = match ? `+${match[1]}` : "+91";
            const localRaw = match ? match[2] : String(raw);
            const localDigits = localRaw.replace(/\D/g, "").slice(0, 10);
            value = localDigits ? `${parsedCode} ${localDigits}` : "";
            break;
          }
          case "phone": {
            const raw = resumeData?.PhoneNumber?.[0]?.FormattedNumber || "";
            const match = String(raw).match(/^\+(\d{1,3})\s*(.*)$/);
            const parsedCode = match ? `+${match[1]}` : "+91";
            const localRaw = match ? match[2] : String(raw);
            const localDigits = localRaw.replace(/\D/g, "").slice(0, 10);
            value = localDigits ? `${parsedCode} ${localDigits}` : "";
            break;
          }
          case "alternate_phone": {
            const raw = resumeData?.PhoneNumber?.[1]?.FormattedNumber || "";
            const match = String(raw).match(/^\+(\d{1,3})\s*(.*)$/);
            const parsedCode = match ? `+${match[1]}` : "+91";
            const localRaw = match ? match[2] : String(raw);
            const localDigits = localRaw.replace(/\D/g, "").slice(0, 10);
            value = localDigits ? `${parsedCode} ${localDigits}` : "";
            break;
          }
          case "date_of_birth":
            const dob = resumeData?.DateOfBirth || "";
            value = dob;
            // If we have a valid date of birth, calculate and set the age
            if (dob) {
              const age = calculateAge(dob);
              if (age !== null) {
                newData[section.name] = {
                  ...newData[section.name],
                  age: age.toString()
                };
              }
            }
            break;
          case "age":
            value = calculateAge(resumeData?.DateOfBirth) || "";
            break;
          case "gender":
            value = resumeData?.Gender || "";
            break;
          case "marital_status":
            value = resumeData?.MaritalStatus || "";
            break;
          case "exp_years":
            value = resumeData?.YearsOfExperience || "";
            break;
          case "highest_qualification":
            value = resumeData?.HighestQualification || "";

            break;
          case "current_employer":
            value = resumeData?.CurrentEmployer || "";
            break;
          case "currently_working":
            value = resumeData?.CurrentlyWorking === "Yes";
            break;
          case "professional_start_date":
            value = resumeData?.ProfessionalStartDate || "";
            break;
          case "professional_end_date":
            value = resumeData?.ProfessionalEndDate || "";
            break;
          case "current_job_title":
            value = resumeData?.CurrentJobTitle || "";
            break;
          case "degrees":
            value = resumeData?.ProfessionalDegree || "";
            break;
          case "functional_area":
            value = resumeData?.FunctionalArea || "";
            break;
          case "notice_period":
            value = resumeData?.NoticePeriod || "";
            break;
          case "current_salary":
            value = resumeData?.CurrentSalary?.Amount || "";
            break;
          case "expected_salary":
            value = resumeData?.ExpectedSalary?.Amount || "";
            break;
          case "salary_currency":
            value = resumeData?.CurrentSalary?.Currency || "";
            break;
          case "professional_certificate":
            value = resumeData?.ProfessionalCertificate || "";
            break;
          // case "subject":
          //   value = resumeData?.Subject || "";
          //   break;
          case "street":
            value = resumeData?.Address?.[0]?.Street || "";
            break;
          case "country":
            value = resumeData?.Address?.[0]?.Country || "";
            break;
          case "state":
            value = resumeData?.Address?.[0]?.State || "";
            break;
          case "city":
            value = resumeData?.Address?.[0]?.City || "";
            break;
          case "pincode":
            value = resumeData?.Address?.[0]?.ZipCode || "";
            break;
          case "skill":
            value = resumeData?.SegregatedSkill?.map((s) => s.Skill) || [];
            break;
          case "Skills":
            value = resumeData?.SegregatedSkill?.map((s) => s.Skill) || [];
            break;
          default:
            value = "";
        }

        if (resumeData["SegregatedQualification"]?.length) {
          newData["Education"] = resumeData["SegregatedQualification"].map((edu: any) => ({
            school_name: edu.Institution?.Name || "",
            education_degree: edu.Degree?.DegreeName || "",
            education_specialization: edu.Degree?.Specialization?.[0] || "",
            start_date: edu.StartDate || "",
            end_date: edu.EndDate || "",
          }));
        }

        if (resumeData["SegregatedExperience"]?.length) {
          newData["Experience"] = resumeData["SegregatedExperience"].map((exp: any) => ({
            name_of_company: exp.Employer?.EmployerName || "",
            designation: exp.JobProfile?.FormattedName || "",
            job_responsibilities: exp.JobDescription || "",
            from_date: exp.StartDate || "",
            to_date: exp.EndDate || "",
          }));
        }
        // ✅ Update state using provided onChange
        if (value !== "") {
          newData = {
            ...newData,
            [section.name]: {
              ...(newData?.[section.name] || {}),
              [field.name]: value,
            },
          };
        }
        //       if (resumeData["SegregatedQualification"]?.length) {
        //   const educationList = resumeData["SegregatedQualification"].map((edu) => ({
        //     id: Date.now() + Math.random(),
        //     school_name: edu.Institution?.Name || "",
        //     education_degree: edu.Degree?.DegreeName || "",
        //     education_specialization: edu.Degree?.Specialization?.[0] || "",
        //     start_date: edu.StartDate || "",
        //     end_date: edu.EndDate || "",
        //   }));

        //   newData["Education"] = educationList;
        //   setEducation(educationList); // ✅ update state for rendering
        // }

        // // 🔹 Map Experience
        // if (resumeData["SegregatedExperience"]?.length) {
        //   const experienceList = resumeData["SegregatedExperience"].map((exp) => ({
        //     id: Date.now() + Math.random(),
        //     name_of_company: exp.Employer?.EmployerName || "",
        //     designation: exp.JobProfile?.FormattedName || "",
        //     job_responsibilities: exp.JobDescription || "",
        //     from_date: exp.StartDate || "",
        //     to_date: exp.EndDate || "",
        //   }));

        //   newData["Experience"] = experienceList;
        //   setExperience(experienceList); // ✅ update state for rendering
        // }

      });
    });
    if (newData["Education"]?.length) {
      setEducation(
        newData["Education"].map((edu) => ({ id: Date.now() + Math.random(), ...edu }))
      );
    }

    if (newData["Experience"]?.length) {
      setExperience(
        newData["Experience"].map((exp) => ({ id: Date.now() + Math.random(), ...exp }))
      );
    }

    onChange(newData); // ✅ only one update at the end
  };
  // autoFillForm(sections,res,data);

  // autoFillForm(sections.data,res,data)

  // 🔹 Dynamic Experience & Education Handlers
  const addExperience = () => setExperience((prev) => [...prev, { id: Date.now() }]);
  const removeExperience = (id: number) =>
    setExperience((prev) => prev.filter((exp) => exp.id !== id));

  const addEducation = () => setEducation((prev) => [...prev, { id: Date.now() }]);
  const removeEducation = (id: number) =>
    setEducation((prev) => prev.filter((edu) => edu.id !== id));

  const onSelectResume = async (resume) => {
    try {
      // Set selected resume in parent
      onFileUpload("resume", resume.resume);

      // get extracted data
      const extracted = resume.extracted_data;

      // Autofill fields using your existing logic
      const newResumeData = JSON.stringify(extracted);
      onResumeExtractDataChange?.(newResumeData);
      autoFillForm(sections.data, extracted, data);

      toast({
        title: "Resume Loaded",
        description: "Existing resume data applied successfully."
      });

      setShowResumeDropdown(false);

    } catch (e) {
      console.error(e);
    }
  };

  // Check if user is authenticated
  const isAuthenticated = localStorage.getItem('access_token');


  return (
    <div>
      <Card className="border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">Candidate Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Resume Upload */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center ${errors?.resume ? 'border-destructive' : 'border-border'}`}
            data-has-error={errors?.resume ? "true" : undefined}
          >
            <input
              type="file"
              id="resume"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={handleResumeUpload}
              disabled={parsing}
            />
            <label htmlFor="resume" className="cursor-pointer">
              {parsing ? (
                <div className="flex flex-col items-center">
                  <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
                  <p className="text-sm font-medium">Parsing your resume...</p>
                </div>
              ) : resume ? (
                <div className="flex flex-col items-center">
                  <FileText className="h-12 w-12 text-primary mb-4" />
                  <p className="text-sm font-medium mb-2">{resume.name}</p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById('resume')?.click()}
                      disabled={parsing}
                    >
                      Change
                    </Button>
                    {resumeList?.length > 0 && (
                      <div className="relative">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={async (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            await fetchExistingResumes();
                            setShowResumeDropdown(!showResumeDropdown);
                          }}

                        >
                          Select Existing
                        </Button>
                        {showResumeDropdown && (
                          <div className="absolute z-10 mt-1 w-48 rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5">
                            <div className="py-1">
                              {resumeList.map((resume) => (
                                <button
                                  key={resume.id}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onSelectResume(resume);
                                    setShowResumeDropdown(false);
                                  }}
                                  className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 truncate"
                                >
                                  {resume.file_name || resume.resume.split("/").pop()}
                                </button>
                              ))}

                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <Upload className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-sm font-medium mb-2">Upload Your Resume</p>
                  <p className="text-xs text-muted-foreground">PDF or DOC/DOCX (Max 5MB)</p>
                  <div className="mt-4 space-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById('resume')?.click()}
                      disabled={parsing}
                      className="w-full"
                    >
                      Upload New Resume
                    </Button>
                    {(
                      <div className="relative">
                        {isAuthenticated &&
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full"
                            onClick={async (e) => {
                              e.preventDefault();
                              e.stopPropagation();


                              // if (!isAuthenticated) {
                              //   // Store current URL to redirect back after login
                              //   const currentUrl = window.location.pathname + window.location.search;
                              //   window.location.href = `/auth?redirect=${encodeURIComponent(currentUrl)}`;
                              //   return;
                              // }

                              // If authenticated, proceed with fetching resumes
                              try {
                                await fetchExistingResumes();
                                setShowResumeDropdown(!showResumeDropdown);
                              } catch (error) {
                                console.error('Error fetching resumes:', error);
                              }
                            }}
                          >
                            Select Existing Resume
                          </Button>
                        }
                        {showResumeDropdown && (
                          <div className="absolute z-10 mt-1 w-full rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5">
                            <div className="py-1 max-h-60 overflow-auto">
                              {resumeList.map((resume) => (
                                <button
                                  key={resume.id}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onSelectResume?.(resume);
                                    setShowResumeDropdown(false);
                                  }}
                                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 truncate"
                                  title={resume.file_name}
                                >
                                  {resume.file_name || resume.resume.split("/").pop()}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </label>
            {errors?.resume && (
              <p className="mt-2 text-sm text-destructive text-left">{errors.resume}</p>
            )}
          </div>

          {/* Sections */}
          {sections?.data?.form?.map((section) => {
            const isExpanded = expandedSections[section.name];
            const isExperience = section.name === "Experience";
            const isEducation = section.name === "Education";
            const isSkills = section.name === "Skills";

            const entries = isExperience ? experience : isEducation ? education : [{}];

            return (
              <Collapsible
                key={section.name}
                open={isExpanded}
                onOpenChange={() => toggleSection(section.name)}
              >
                <CollapsibleTrigger className="flex items-center justify-between w-full p-4 bg-primary/10 rounded-lg hover:bg-primary/15 transition-colors border-l-4 border-primary">
                  <h3 className="text-lg font-bold text-primary">{section.label}</h3>
                  {isExpanded ? (
                    <ChevronUp className="h-5 w-5 text-primary" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-primary" />
                  )}
                </CollapsibleTrigger>

                <CollapsibleContent className="pt-4 space-y-4">
                  {entries.map((entry, index) => (
                    <div
                      key={entry.id || index}
                      className={`p-4 border rounded-lg space-y-4 ${(isExperience || isEducation) && "bg-muted/30"
                        }`}
                    >
                      {(isExperience || isEducation) && (
                        <div className="flex justify-between items-center">
                          <h4 className="font-medium">
                            {section.label} {index + 1}
                          </h4>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              isExperience
                                ? removeExperience(entry.id)
                                : removeEducation(entry.id)
                            }
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                      <div className={`grid ${isSkills ? "grid-cols-1" : "md:grid-cols-2"} gap-4`}>
                        {section?.fields?.map((field) => {
                          // field.name === "country" ? (
                          //   field.options = countries.map((country) => country.name);
                          //   <FormFieldRenderer
                          //     key={field.name}
                          //     field={field}
                          //     value={data?.[section.name]?.[field.name] || ""}
                          //     onChange={(value) =>
                          //     handleFieldChange(section.name, field.name, value)
                          //   }
                          //   error={errors[`${section.name}.${field.name}`]}
                          // />
                          // ):(
                          //   <FormFieldRenderer
                          //     key={field.name}
                          //     field={field}
                          //     value={data?.[section.name]?.[field.name] || ""}
                          //     onChange={(value) =>
                          //     handleFieldChange(section.name, field.name, value)
                          //   }
                          //   error={errors[`${section.name}.${field.name}`]}
                          // />
                          // )
                          if (field.name === "country" && countries?.length) {
                            field = {
                              ...field,
                              options: countries.map((country) => ({
                                label: country.name,
                                value: country.id,
                              })),
                            };
                          }
                          if (field.name === "state" && states?.length) {
                            field = {
                              ...field,
                              options: states.map((state) => ({
                                label: state.name,
                                value: state.id,
                              })),
                            };
                          }
                          if (field.name === "city" && cities?.length) {
                            field = {
                              ...field,
                              options: cities.map((city) => ({
                                label: city.name,
                                value: city.id,
                              })),
                            };
                          }
                          if (field.name === "subject" && subjectSpecializations?.length) {
                            field = {
                              ...field,
                              options: subjectSpecializations.map((s) => ({
                                label: s.name,
                                value: s.id,
                              })),
                            };
                          }
                          if (field.name === "degrees" && degrees?.length) {
                            field = {
                              ...field,
                              options: degrees.map((degree) => (degree.name)),
                            };
                          }
                          if (field.name === "salary_currency") {
                            field = {
                              ...field,
                              options: currencies.map((c) => c.code),
                            };
                          }
                          if (field.name === "degrees") {
                            const currentVal = (isExperience || isEducation)
                              ? data?.[section.name]?.[index]?.[field.name]
                              : data?.[section.name]?.[field.name];
                            if (currentVal) {
                              const opts = Array.isArray(field.options) ? field.options : [];
                              if (!opts.includes(currentVal)) {
                                field = {
                                  ...field,
                                  options: [...opts, currentVal],
                                };
                              }
                            }
                          }
                          if (field.name === "subject") {
                          }
                          if (field.name === "highest_qualification") {
                            const currentVal = (isExperience || isEducation)
                              ? data?.[section.name]?.[index]?.[field.name]
                              : data?.[section.name]?.[field.name];
                            if (currentVal) {
                              const opts = Array.isArray(field.options) ? field.options : [];
                              if (!opts.includes(currentVal)) {
                                field = {
                                  ...field,
                                  options: [...opts, currentVal],
                                };
                              }
                            }
                          }
                          const errorKey = (isExperience || isEducation)
                            ? `${section.name}[${index}].${field.name}`
                            : `${section.name}.${field.name}`;
                          const fieldError = errors?.[errorKey] || errors?.[`${section.name}.${field.name}`];
                          const wrapperId = `field-${section.name}-${isExperience || isEducation ? index : ""}-${field.name}`;
                          return (
                            <div
                              key={`${field.name}-${index}`}
                              id={wrapperId}
                              data-has-error={fieldError ? "true" : undefined}
                            >
                              <FormFieldRenderer
                                field={field}
                                value={
                                  (isExperience || isEducation)
                                    ? data?.[section.name]?.[index]?.[field.name] || ""
                                    : data?.[section.name]?.[field.name] || ""
                                }
                                onChange={(value) =>
                                  handleFieldChange(section.name, field.name, value, isExperience || isEducation ? index : undefined)
                                }
                                error={fieldError}
                                disabled={field.name === 'age' ||
                                  (field.name === 'professional_end_date' &&
                                    data?.[section.name]?.currently_working === true)}
                              />
                            </div>

                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {(isExperience || isEducation) && (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() =>
                        isExperience ? addExperience() : addEducation()
                      }
                    >
                      <Plus className="h-4 w-4 mr-2" /> Add {section.label}
                    </Button>
                  )}
                </CollapsibleContent>
              </Collapsible>
            );
          })}

          {/* Attachments */}
          <Card className="border-border/50 shadow-sm">
            <CardHeader className="bg-primary/5">
              <CardTitle className="text-base font-semibold text-primary">
                Attachments
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Cover Letter */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Cover Letter</label>
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center bg-muted/30 relative">
                    {!coverLetter ? (
                      <>
                        <Upload className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm font-medium text-foreground">
                          Upload Cover Letter
                        </p>
                        <p className="text-xs text-muted-foreground">
                          PDF or DOCX (max. 5MB)
                        </p>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) => handleFileChange(e, "coverLetter")}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                      </>
                    ) : (
                      <div className="flex items-center justify-between bg-muted p-3 rounded-md">
                        <p className="text-sm truncate">{coverLetter.name}</p>
                        <button
                          type="button"
                          onClick={() => removeFile("coverLetter")}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Certificate */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Certificate</label>
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center bg-muted/30 relative">
                    {!certificate ? (
                      <>
                        <Upload className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm font-medium text-foreground">
                          Upload Certificate
                        </p>
                        <p className="text-xs text-muted-foreground">
                          PDF or DOCX (max. 5MB)
                        </p>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) => handleFileChange(e, "certificate")}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                      </>
                    ) : (
                      <div className="flex items-center justify-between bg-muted p-3 rounded-md">
                        <p className="text-sm truncate">{certificate.name}</p>
                        <button
                          type="button"
                          onClick={() => removeFile("certificate")}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </CardContent>

        {/* Terms and Conditions Checkbox */}
        <div className="px-4 pb-4">
          <div className="flex items-start space-x-3">
            <Checkbox
              id="terms"
              checked={data.termsAccepted || false}
              onCheckedChange={(checked) => {
                onChange({ ...data, termsAccepted: Boolean(checked) });
                if (checked) {
                  const newErrors = { ...errors };
                  delete newErrors.termsAccepted;
                  onErrorUpdate(newErrors);
                }
              }}
              className={`mt-1 ${errors.termsAccepted ? 'border-destructive' : ''}`}
            />
            <div className="grid gap-1.5 leading-none">
              <label
                htmlFor="terms"
                className="text-sm font-medium leading-6 peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                I confirm my information is accurate and I agree to Edjobster's{" "}
                <a
                  href="https://edjobster.com/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline hover:text-primary/80 transition-colors"
                >
                  Privacy Policy
                </a>{" "}
                and{" "}
                <a
                  href="https://edjobster.com/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline hover:text-primary/80 transition-colors"
                >
                  Terms of Service
                </a>
                . I consent to being contacted regarding job opportunities and relevant updates (opt-out anytime).
                <span className="text-destructive">*</span>
              </label>
              {errors.termsAccepted && (
                <p className="text-sm font-medium text-destructive">{errors.termsAccepted}</p>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
