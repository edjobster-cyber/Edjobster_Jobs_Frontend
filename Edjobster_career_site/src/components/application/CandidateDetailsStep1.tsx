import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Upload, FileText, Loader2, ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import logoImage from "@/assets/logo.png";
import api from "@/api/axios";
import { FormFieldRenderer } from "./FormFieldRenderer";

const candidateSchema = z.object({
  // Personal Details
  firstName: z.string().min(1, "First name is required"),
  middleName: z.string().optional(),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  alternateEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  alternatePhone: z.string().optional(),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  age: z.string().optional(),
  gender: z.string().min(1, "Gender is required"),
  maritalStatus: z.string().min(1, "Marital status is required"),

  // Professional Details
  totalExperience: z.string().min(1, "Total experience is required"),
  highestQualification: z.string().min(1, "Highest qualification is required"),
  currentEmployer: z.string().optional(),
  currentJobTitle: z.string().min(1, "Current job title is required"),
  currentlyWorking: z.boolean().default(false),
  employmentStartDate: z.string().optional(),
  employmentEndDate: z.string().optional(),
  professionalDegree: z.string().min(1, "Professional degree is required"),
  professionalCertificate: z.string().optional(),
  functionalArea: z.string().min(1, "Functional area is required"),
  currentSalary: z.string().optional(),
  expectedSalary: z.string().optional(),
  currency: z.string().optional(),
  noticePeriod: z.string().optional(),

  // Address
  street: z.string().min(1, "Street is required"),
  country: z.string().min(1, "Country is required"),
  state: z.string().min(1, "State is required"),
  city: z.string().min(1, "City is required"),
  pincode: z.string().min(1, "Pincode is required"),
});

type CandidateFormData = z.infer<typeof candidateSchema>;

type Webform = {
  form?: string;
};

interface Props {
  initialData?: Partial<CandidateFormData>;
  onNext: (data: any) => void;
  onBack: () => void;
  webform?: Webform;
}

export function CandidateDetailsStep({ initialData, webform, onNext, onBack }: Props) {
  const { toast } = useToast();
  const [resume, setResume] = useState<File | null>(null);
  const [coverLetter, setCoverLetter] = useState<File | null>(null);
  const [certificates, setCertificates] = useState<File[]>([]);
  const [parsing, setParsing] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [experience, setExperience] = useState<any[]>([]);
  const [education, setEducation] = useState<any[]>([]);

  const [sectionsOpen, setSectionsOpen] = useState({
    personal: true,
    professional: true,
    address: true,
    skills: true,
    experience: true,
    education: true,
    attachments: true,
  });
  console.log(webform)
  const form = useForm<CandidateFormData>({
    resolver: zodResolver(candidateSchema),
    defaultValues: initialData || {},
  });

  const calculateAge = (dob: string) => {
    if (!dob) return "";
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age.toString();
  };

  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "dateOfBirth" && value.dateOfBirth) {
        form.setValue("age", calculateAge(value.dateOfBirth));
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.match(/\.(pdf|docx?)$/i)) {
      toast({
        title: "Invalid file format",
        description: "Please upload a PDF or DOC/DOCX file",
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }

    setResume(file);
    setParsing(true);

    const formData = new FormData();
    formData.append("resume", file);

    const normalizeDate = (value?: string) => {
      if (!value) return "";
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? "" : date.toISOString().split("T")[0];
    };

    try {
      const response = await api.post("candidate/generate-extract/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const parsed = response?.data ?? {};

      const personal = parsed["Personal Details"] ?? parsed.personalDetails ?? {};
      if (personal.first_name) form.setValue("firstName", personal.first_name);
      if (personal.middle_name !== undefined) form.setValue("middleName", personal.middle_name ?? "");
      if (personal.last_name) form.setValue("lastName", personal.last_name);
      if (personal.email) form.setValue("email", personal.email);
      if (personal.alternate_email !== undefined) form.setValue("alternateEmail", personal.alternate_email ?? "");
      if (personal.mobile) form.setValue("phone", personal.mobile);
      if (personal.alternate_mobile !== undefined) form.setValue("alternatePhone", personal.alternate_mobile ?? "");
      if (personal.date_of_birth) form.setValue("dateOfBirth", normalizeDate(personal.date_of_birth));
      if (personal.gender) form.setValue("gender", personal.gender);
      if (personal.marital_status) form.setValue("maritalStatus", personal.marital_status);

      const professional = parsed["Professional Details"] ?? parsed.professionalDetails ?? {};
      if (professional.exp_years) form.setValue("totalExperience", professional.exp_years.toString());
      if (professional.highest_qualification) form.setValue("highestQualification", professional.highest_qualification);
      if (professional.current_employer !== undefined) form.setValue("currentEmployer", professional.current_employer ?? "");
      if (professional.current_job_title) form.setValue("currentJobTitle", professional.current_job_title);
      if (professional.currently_working !== undefined) {
        const working = typeof professional.currently_working === "string"
          ? professional.currently_working.toLowerCase() === "yes"
          : Boolean(professional.currently_working);
        form.setValue("currentlyWorking", working);
      }
      if (professional.professional_start_date) {
        form.setValue("employmentStartDate", normalizeDate(professional.professional_start_date));
      }
      if (professional.professional_end_date) {
        form.setValue("employmentEndDate", normalizeDate(professional.professional_end_date));
      }
      if (professional.degrees) form.setValue("professionalDegree", professional.degrees);
      if (professional.functional_area) form.setValue("functionalArea", professional.functional_area);
      if (professional.notice_period !== undefined) form.setValue("noticePeriod", professional.notice_period ?? "");
      if (professional.current_salary !== undefined) form.setValue("currentSalary", professional.current_salary ?? "");
      if (professional.expected_salary !== undefined) form.setValue("expectedSalary", professional.expected_salary ?? "");
      if (professional.salary_currency !== undefined) form.setValue("currency", professional.salary_currency ?? "");

      const address = parsed.Address ?? parsed.address ?? {};
      if (address.street !== undefined) form.setValue("street", address.street ?? "");
      if (address.country?.name || address.country?.Name) {
        form.setValue("country", address.country.name ?? address.country.Name);
      }
      if (address.state?.name || address.state?.Name) {
        form.setValue("state", address.state.name ?? address.state.Name);
      }
      if (address.city?.name || address.city?.Name) {
        form.setValue("city", address.city.name ?? address.city.Name);
      }
      if (address.pincode !== undefined) form.setValue("pincode", address.pincode ?? "");

      const skillsResponse = parsed.Skills?.skill ?? parsed.skills ?? [];
      if (Array.isArray(skillsResponse)) {
        setSkills(skillsResponse.filter((skill: string) => Boolean(skill?.trim())));
      }

      const experienceResponse = Array.isArray(parsed.Experience) ? parsed.Experience : [];
      setExperience(
        experienceResponse.map((exp: any, index: number) => ({
          id: Date.now() + index,
          company: exp.name_of_company ?? exp.company ?? "",
          designation: exp.designation ?? "",
          responsibilities: exp.job_responsibilities ?? exp.responsibilities ?? "",
          fromDate: normalizeDate(exp.from_date ?? exp.fromDate),
          toDate: normalizeDate(exp.to_date ?? exp.toDate),
        }))
      );

      const educationResponse = Array.isArray(parsed.Education) ? parsed.Education : [];
      setEducation(
        educationResponse.map((edu: any, index: number) => ({
          id: Date.now() + experienceResponse.length + index,
          schoolName: edu.school_name ?? edu.schoolName ?? "",
          degree: edu.education_degree ?? edu.degree ?? "",
          specialization: edu.education_specialization ?? edu.specialization ?? "",
          startDate: normalizeDate(edu.start_date ?? edu.startDate),
          endDate: normalizeDate(edu.end_date ?? edu.endDate),
        }))
      );

      toast({
        title: "Resume parsed successfully",
        description: "We pre-filled your details from the uploaded resume. Please review before continuing.",
      });
    } catch (error) {
      console.error("Error parsing resume:", error);
      toast({
        title: "Resume parsing failed",
        description: "We couldn't extract details from the uploaded file. Please fill the form manually.",
        variant: "destructive",
      });
    } finally {
      setParsing(false);
      e.target.value = "";
    }
  };

  const handleCoverLetterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setCoverLetter(file);
  };

  const handleCertificatesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setCertificates(prev => [...prev, ...files]);
  };

  const removeCertificate = (index: number) => {
    setCertificates(prev => prev.filter((_, i) => i !== index));
  };

  const addSkill = () => {
    if (skillInput.trim() && !skills.includes(skillInput.trim())) {
      setSkills([...skills, skillInput.trim()]);
      setSkillInput("");
    }
  };

  const removeSkill = (skill: string) => {
    setSkills(skills.filter(s => s !== skill));
  };

  const addExperience = () => {
    setExperience([...experience, {
      id: Date.now(),
      company: "",
      designation: "",
      responsibilities: "",
      fromDate: "",
      toDate: "",
    }]);
  };

  const removeExperience = (id: number) => {
    setExperience(experience.filter(exp => exp.id !== id));
  };

  const updateExperience = (id: number, field: string, value: string) => {
    setExperience(experience.map(exp =>
      exp.id === id ? { ...exp, [field]: value } : exp
    ));
  };

  const addEducation = () => {
    setEducation([...education, {
      id: Date.now(),
      schoolName: "",
      degree: "",
      specialization: "",
      startDate: "",
      endDate: "",
    }]);
  };

  const removeEducation = (id: number) => {
    setEducation(education.filter(edu => edu.id !== id));
  };

  const updateEducation = (id: number, field: string, value: string) => {
    setEducation(education.map(edu =>
      edu.id === id ? { ...edu, [field]: value } : edu
    ));
  };

  const onSubmit = (data: CandidateFormData) => {
    onNext({ ...data, skills, experience, education, resume: resume?.name });
  };

  const toggleSection = (section: keyof typeof sectionsOpen) => {
    setSectionsOpen(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // const DynamicField = ({ fieldData, form }) => {
  //   switch (fieldData.type) {
  //     case "Single Line":
  //       return (
  //         <FormField control={form.control} name={fieldData.name}
  //           render={({ field }) => (
  //             <FormItem>
  //               <FormLabel>{fieldData.label}</FormLabel>
  //               <FormControl><Input placeholder={fieldData.placeholder || ""} {...field} /></FormControl>
  //               <FormMessage />
  //             </FormItem>
  //           )}
  //         />
  //       );

  //     case "Multi-Line":
  //       return (
  //         <FormField control={form.control} name={fieldData.name}
  //           render={({ field }) => (
  //             <FormItem>
  //               <FormLabel>{fieldData.label}</FormLabel>
  //               <FormControl>
  //                 <textarea rows={4} className="w-full border rounded-md px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-primary"
  //                   placeholder={fieldData.placeholder || ""} {...field} />
  //               </FormControl>
  //               <FormMessage />
  //             </FormItem>
  //           )}
  //         />
  //       );

  //     case "Email":
  //       return (
  //         <FormField control={form.control} name={fieldData.name}
  //           render={({ field }) => (
  //             <FormItem>
  //               <FormLabel>{fieldData.label}</FormLabel>
  //               <FormControl><Input type="email" placeholder={fieldData.placeholder || ""} {...field} /></FormControl>
  //               <FormMessage />
  //             </FormItem>
  //           )}
  //         />
  //       );

  //     case "Phone":
  //       return (
  //         <FormField control={form.control} name={fieldData.name}
  //           render={({ field }) => (
  //             <FormItem>
  //               <FormLabel>{fieldData.label}</FormLabel>
  //               <FormControl><Input type="tel" placeholder={fieldData.placeholder || ""} {...field} /></FormControl>
  //               <FormMessage />
  //             </FormItem>
  //           )}
  //         />
  //       );

  //     case "Number":
  //       return (
  //         <FormField control={form.control} name={fieldData.name}
  //           render={({ field }) => (
  //             <FormItem>
  //               <FormLabel>{fieldData.label}</FormLabel>
  //               <FormControl><Input type="number" placeholder={fieldData.placeholder || ""} {...field} /></FormControl>
  //               <FormMessage />
  //             </FormItem>
  //           )}
  //         />
  //       );

  //     case "Pick List":
  //       return (
  //         <FormField control={form.control} name={fieldData.name}
  //           render={({ field }) => (
  //             <FormItem>
  //               <FormLabel>{fieldData.label}</FormLabel>
  //               <Select onValueChange={field.onChange} value={field.value}>
  //                 <FormControl>
  //                   <SelectTrigger><SelectValue placeholder={`Select ${fieldData.label}`} /></SelectTrigger>
  //                 </FormControl>
  //                 <SelectContent>
  //                   {fieldData.options?.map((opt, i) => (
  //                     <SelectItem key={i} value={opt}>{opt}</SelectItem>
  //                   ))}
  //                 </SelectContent>
  //               </Select>
  //               <FormMessage />
  //             </FormItem>
  //           )}
  //         />
  //       );

  //     case "Multi Select":
  //       return (
  //         <FormField control={form.control} name={fieldData.name}
  //           render={({ field }) => (
  //             <FormItem>
  //               <FormLabel>{fieldData.label}</FormLabel>
  //               <FormControl>
  //                 <div className="border rounded-md p-2 space-y-2">
  //                   {fieldData.options?.map((opt, i) => {
  //                     const selected = Array.isArray(field.value) && field.value.includes(opt);
  //                     return (
  //                       <div key={i} className="flex items-center gap-2">
  //                         <Checkbox
  //                           checked={selected}
  //                           onCheckedChange={(checked) =>
  //                             field.onChange(checked ? [...(field.value || []), opt] : field.value.filter((v) => v !== opt))
  //                           }
  //                         />
  //                         <label>{opt}</label>
  //                       </div>
  //                     );
  //                   })}
  //                 </div>
  //               </FormControl>
  //               <FormMessage />
  //             </FormItem>
  //           )}
  //         />
  //       );

  //     case "Date":
  //       return (
  //         <FormField control={form.control} name={fieldData.name}
  //           render={({ field }) => (
  //             <FormItem className="flex flex-col">
  //               <FormLabel>{fieldData.label}</FormLabel>
  //               <FormControl>
  //                 <Input type="date" value={field.value || ""} onChange={(e) => field.onChange(e.target.value)} />
  //               </FormControl>
  //               <FormMessage />
  //             </FormItem>
  //           )}
  //         />
  //       );

  //     case "Checkbox":
  //       return (
  //         <FormField
  //           control={form.control}
  //           name={fieldData.name}
  //           render={({ field }) => (
  //             <FormItem className="flex flex-row items-start space-x-3 space-y-0 md:col-span-2">
  //               <FormControl>
  //                 <Checkbox
  //                   checked={field.value}
  //                   onCheckedChange={field.onChange}
  //                 />
  //               </FormControl>
  //               <div className="space-y-1 leading-none">
  //                 <FormLabel>{fieldData.label}</FormLabel>
  //               </div>
  //             </FormItem>
  //           )}
  //         />
  //       );

  //     default:
  //       return null;
  //   }
  // };

  const handleFieldChange = (sectionName: string, fieldName: string, value: any) => {
    const newData = { ...data };
    if (!newData[sectionName]) {
      newData[sectionName] = {};
    }
    newData[sectionName][fieldName] = value;
    onChange(newData);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardHeader>
          <CardTitle className="text-2xl">Candidate Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Resume Upload */}
          <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
            <input
              type="file"
              id="resume"
              accept=".pdf,.doc,.docx"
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
                  <Button type="button" variant="outline" size="sm">
                    Change Resume
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <Upload className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-sm font-medium mb-2">Upload Your Resume</p>
                  <p className="text-xs text-muted-foreground">PDF or DOC/DOCX (Max 5MB)</p>
                  <Button type="button" variant="outline" size="sm" className="mt-4">
                    Browse Files
                  </Button>
                </div>
              )}
            </label>
          </div>

          {/* Personal Details */}
          {webform?.data?.form?.map((section) => (
            <Collapsible
              key={section.name}
              open={sectionsOpen[section.name]}
              onOpenChange={() => toggleSection(section.name)}
            >
              <CollapsibleTrigger className="flex items-center justify-between w-full p-4 bg-primary/10 rounded-lg hover:bg-primary/15 transition-colors border-l-4 border-primary">
                <h3 className="text-lg font-bold text-primary">{section.label}</h3>
                {sectionsOpen[section.name] ? (
                  <ChevronUp className="h-5 w-5 text-primary" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-primary" />
                )}
              </CollapsibleTrigger>

              <CollapsibleContent className="pt-4">
                {section.name === "Skills" ? (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        className="flex-1"
                        placeholder="Add skill"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                      />
                      <Button type="button" onClick={addSkill} variant="outline">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {skills.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {skills.map((skill) => (
                          <Badge key={skill} variant="secondary" className="gap-1">
                            {skill}
                            <button type="button" onClick={() => removeSkill(skill)}>
                              <X className="h-3 w-3 ml-1" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                ) :

                  section.name === "Experience" ? (
                    <div className="space-y-4">
                      {experience.map((exp, index) => (
                        <div key={exp.id} className="p-4 border rounded-lg space-y-4">
                          <div className="flex justify-between">
                            <h4 className="font-medium">Experience {index + 1}</h4>
                            <Button variant="ghost" size="sm" onClick={() => removeExperience(exp.id)}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="grid md:grid-cols-2 gap-4">
                            {section.fields?.map((field, i) => (
                              <FormFieldRenderer
                                field={field}
                                value={initialData?.[section?.name]?.[field?.name]}
                                onChange={(value) => handleFieldChange(section?.name, field?.name, value)}
                                error={initialData?.[`${section?.name}.${field?.name}`]}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                      <Button type="button" onClick={addExperience} variant="outline" className="w-full">
                        <Plus className="h-4 w-4 mr-2" /> Add Experience
                      </Button>
                    </div>
                  ) :

                    section.name === "Education" ? (
                      <div className="space-y-4">
                        {education.map((edu, index) => (
                          <div key={edu.id} className="p-4 border rounded-lg space-y-4">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-medium">Education {index + 1}</h4>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeEducation(edu.id)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                              {section.fields?.map((field, i) => (
                                <FormFieldRenderer
                                  field={field}
                                  value={initialData?.[section?.name]?.[field?.name]}
                                  onChange={(value) => handleFieldChange(section?.name, field?.name, value)}
                                  error={initialData?.[`${section?.name}.${field?.name}`]}
                                />
                              ))}
                            </div>
                          </div>
                        ))}
                        <Button type="button" onClick={addEducation} variant="outline" className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Education
                        </Button>
                      </div>
                    ) :

                      (
                        <div className="grid md:grid-cols-2 gap-4">
                          {section.fields?.map((field, i) => (
                            <FormFieldRenderer
                              field={field}
                              value={initialData?.[section?.name]?.[field?.name]}
                              onChange={(value) => handleFieldChange(section?.name, field?.name, value)}
                              error={initialData?.[`${section?.name}.${field?.name}`]}
                            />
                          ))}
                        </div>
                      )}
              </CollapsibleContent>
            </Collapsible>
          ))}

          {/* Attachments */}
          <Collapsible open={sectionsOpen.attachments} onOpenChange={() => toggleSection("attachments")}>
            <CollapsibleTrigger className="flex items-center justify-between w-full p-4 bg-primary/10 rounded-lg hover:bg-primary/15 transition-colors border-l-4 border-primary">
              <h3 className="text-lg font-bold text-primary">Attachments</h3>
              {sectionsOpen.attachments ? <ChevronUp className="h-5 w-5 text-primary" /> : <ChevronDown className="h-5 w-5 text-primary" />}
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Cover Letter */}
                <div>
                  <Label>Cover Letter</Label>
                  <div className="mt-2">
                    <input
                      type="file"
                      id="coverLetter"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={handleCoverLetterUpload}
                    />
                    <label htmlFor="coverLetter" className="cursor-pointer">
                      {coverLetter ? (
                        <div className="flex items-center gap-2 p-3 border rounded-lg bg-muted/50">
                          <FileText className="h-5 w-5 text-primary" />
                          <span className="text-sm flex-1">{coverLetter.name}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.preventDefault();
                              setCoverLetter(null);
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors">
                          <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-sm font-medium">Upload Cover Letter</p>
                          <p className="text-xs text-muted-foreground mt-1">PDF or DOC/DOCX</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                {/* Certificates */}
                <div>
                  <Label>Certificates</Label>
                  <div className="mt-2 space-y-3">
                    {certificates.map((cert, index) => (
                      <div key={index} className="flex items-center gap-2 p-3 border rounded-lg bg-muted/50">
                        <FileText className="h-5 w-5 text-primary" />
                        <span className="text-sm flex-1">{cert.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeCertificate(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <input
                      type="file"
                      id="certificates"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                      className="hidden"
                      multiple
                      onChange={handleCertificatesUpload}
                    />
                    <label htmlFor="certificates" className="cursor-pointer block">
                      <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors">
                        <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm font-medium">Upload Certificates</p>
                        <p className="text-xs text-muted-foreground mt-1">PDF, DOC/DOCX, or Images</p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Action Buttons */}
          <div className="flex justify-between pt-6 border-t">
            <Button type="button" variant="outline" onClick={onBack}>
              Back
            </Button>
            <Button type="submit">
              Next: Assessments
            </Button>
          </div>

          {/* Support Section */}
          <div className="text-center text-sm text-muted-foreground mt-4 pb-4">
            Facing issues while applying for this job?{" "}
            <a href="mailto:info@edjobster.com" className="text-primary hover:underline">
              Email us at: info@edjobster.com
            </a>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-center gap-2 py-4 border-t">
            <span className="text-sm text-muted-foreground">Powered by</span>
            <img src={logoImage} alt="Edjobster" className="h-6" />
          </div>
        </CardContent>
      </form>
    </Form>
  );
}
