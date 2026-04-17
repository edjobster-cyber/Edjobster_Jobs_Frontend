import { useEffect, useState } from "react";
import type React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Loader2, Plus, User } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import api from "@/api/axios";

interface ProfileData {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  location?: string;
  headline?: string;
  avatar_url?: string;
  visible_to_recruiters: boolean;
  profile_completion: number;
}

interface WorkExperience {
  id: string;
  role: string;
  company_name: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description?: string;
}

interface Education {
  id: string;
  degree: string;
  institute: string;
  start_year: string;
  end_year: string;
  cgpa?: string;
}

interface Skill {
  id: string;
  skill_name: string;
}

interface SocialLinks {
  linkedin_url?: string;
  github_url?: string;
  twitter_url?: string;
  portfolio_url?: string;
}

const Profile = () => {
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [workExperience, setWorkExperience] = useState<WorkExperience[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLinks | null>(null);
  const [newSkill, setNewSkill] = useState("");
  const [updatingPhoto, setUpdatingPhoto] = useState(false);
  const [expDialogOpen, setExpDialogOpen] = useState(false);
  const [savingExp, setSavingExp] = useState(false);
  // Backend persisted blob (id, profile_photo, data:{ profile, skills, education, experience, socialLinks })
  const [profileData, setProfileData] = useState<any>(null);
  const [newExp, setNewExp] = useState<{
    role: string;
    company_name: string;
    start_date: string;
    end_date: string;
    is_current: boolean;
    description: string;
  }>({ role: "", company_name: "", start_date: "", end_date: "", is_current: false, description: "" });
  const [eduDialogOpen, setEduDialogOpen] = useState(false);
  const [savingEdu, setSavingEdu] = useState(false);
  const [newEdu, setNewEdu] = useState<{
    degree: string;
    institute: string;
    start_year: string;
    end_year: string;
    cgpa: string;
  }>({ degree: "", institute: "", start_year: "", end_year: "", cgpa: "" });

  type StorageShape = {
    profile: ProfileData;
    experience: WorkExperience[];
    education: Education[];
    skills: Skill[];
    socialLinks: SocialLinks;
  };


  const calculateProfileCompletion = (data: StorageShape) => {
  let completion = 0;

  // --- Basic Info (45%) ---
  const basicFields = [
    data.profile.full_name,
    data.profile.email,
    data.profile.phone,
    data.profile.location,
    data.profile.headline
  ];
  const basicFilled = basicFields.filter(v => v && v.trim() !== "").length;
  completion += (basicFilled / basicFields.length) * 45;

  // --- Experience (25%) ---
  if (data.experience.length > 0) completion += 25;

  // --- Education (20%) ---
  if (data.education.length > 0) completion += 20;

  // --- Skills (10%) ---
  if (data.skills.length > 0) completion += 10;

  // ❌ Social links removed (0%)
  // No calculation for socialLinks

  return Math.round(completion);
};



  // Persist helper: accept partial updates, compose full payload from current state
  const persistAll = async (partial?: Partial<StorageShape> & { profile_photo?: string; candidate?: string }) => {
    const composed: StorageShape = {
      profile: partial?.profile ?? (profile as ProfileData),
      experience: partial?.experience ?? workExperience,
      education: partial?.education ?? education,
      skills: partial?.skills ?? skills,
      socialLinks: partial?.socialLinks ?? (socialLinks || {}),
    };

    const completion = calculateProfileCompletion(composed);
    composed.profile.profile_completion = completion;

    const id = profileData?.id;
    const url = id
      ? `candidate/candidate-profile/${id}/`
      : `candidate/candidate-profile/`;

    const payload = {
      data: composed,
      // profile_photo: partial?.profile_photo ?? profileData?.profile_photo ?? undefined,
      candidate: partial?.candidate ?? profileData?.candidate ?? undefined,
    } as any;

    if (id) {
      await api.put(url, payload);
    } else {
      const res = await api.post(url, payload);
      setProfileData((prev) => ({
        ...(prev || { data: {} as any }),
        id: res.data?.data?.id,
        profile_photo: res.data?.data?.profile_photo ?? prev?.profile_photo,
        candidate: res.data?.data?.candidate ?? prev?.candidate,
        data: composed as any,
      }));
    }
  };

  const handleUpdatePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUpdatingPhoto(true);

      const form = new FormData();
      form.append("profile_photo", file);
      // Compose full data snapshot for backend
      const snapshot: StorageShape = {
        profile: (profile as ProfileData),
        experience: workExperience,
        education: education,
        skills: skills,
        socialLinks: socialLinks || {},
      };
      form.append("data", JSON.stringify(snapshot));
      form.append("candidate", profileData?.candidate ?? undefined);

      const id = profileData?.id;
      const url = id ? `candidate/candidate-profile/${id}/` : `candidate/candidate-profile/`;

      if (id) {
        await api.put(url, form, { headers: { "Content-Type": "multipart/form-data" } });
      } else {
        await api.post(url, form, { headers: { "Content-Type": "multipart/form-data" } });
      }


      // Optimistic UI update for avatar preview
      const localUrl = URL.createObjectURL(file);
      setProfileData((prev) => (prev ? { ...prev, profile_photo: localUrl } : prev));
      toast.success("Profile photo updated");
    } catch (error: any) {
      toast.error("Failed to upload profile photo");
    } finally {
      setUpdatingPhoto(false);
      // reset input value so the same file can be selected again if needed
      try {
        e.target.value = "";
      } catch { }
    }
  };


  const addExperience = async () => {
    if (!newExp.role.trim() || !newExp.company_name.trim() || !newExp.start_date) {
      toast.error("Please fill role, company, and start date");
      return;
    }

    try {
      setSavingExp(true);
      const exp: WorkExperience = {
        id: Date.now().toString(),
        role: newExp.role,
        company_name: newExp.company_name,
        start_date: newExp.start_date,
        end_date: newExp.is_current ? null : (newExp.end_date || null),
        is_current: newExp.is_current,
        description: newExp.description || undefined,
      };
      let nextExperience: WorkExperience[] = [exp, ...workExperience];
      setWorkExperience((prev) => {
        const updated = [exp, ...prev];
        nextExperience = updated;
        return updated;
      });
      await persistAll({ experience: nextExperience });
      setExpDialogOpen(false);
      setNewExp({ role: "", company_name: "", start_date: "", end_date: "", is_current: false, description: "" });
      toast.success("Experience added");
    } catch (error: any) {
      toast.error("Failed to add experience");
    } finally {
      setSavingExp(false);
    }
  };

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      const res = await api.get("candidate/candidate-profile/");
      const d = res.data.data;
      setProfileData({
        id: d?.id ?? undefined,
        profile_photo: d?.profile_photo ?? "",
        candidate: d?.candidate ?? undefined,
        data: {
          profile: {
            id: d?.id ?? "",
            full_name: d?.data?.profile?.full_name ?? "",
            email: d?.data?.profile?.email ?? "",
            phone: d?.data?.profile?.phone ?? "",
            location: d?.data?.profile?.location ?? "",
            headline: d?.data?.profile?.headline ?? "",
            profile_completion: d?.data?.profile?.profile_completion ?? 0,
            visible_to_recruiters: d?.data?.profile?.visible_to_recruiters ?? false,
          },
          skills: d?.data?.skills ?? [],
          education: d?.data?.education ?? [],
          experience: d?.data?.experience ?? [],
          socialLinks: d?.data?.socialLinks ?? {},
        },
      } as any);

      // Populate individual working states for UI
      setProfile({
        id: d?.id ?? "",
        full_name: d?.data?.profile?.full_name ?? "",
        email: d?.data?.profile?.email ?? "",
        phone: d?.data?.profile?.phone ?? "",
        location: d?.data?.profile?.location ?? "",
        headline: d?.data?.profile?.headline ?? "",
        profile_completion: d?.data?.profile?.profile_completion ?? 0,
        visible_to_recruiters: d?.data?.profile?.visible_to_recruiters ?? false,
      });
      setSkills(d?.data?.skills ?? []);
      setEducation(d?.data?.education ?? []);
      setWorkExperience(d?.data?.experience ?? []);
      setSocialLinks(d?.data?.socialLinks ?? {});
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 404) {
        try {
          const raw = typeof window !== "undefined" ? localStorage.getItem("user") : null;
          const u = raw ? JSON.parse(raw) : null;
          const first = u?.first_name || "";
          const last = u?.last_name || "";
          const full = `${first} ${last}`.trim();
          const email = u?.email || "";
          const fallbackProfile = {
            id: "",
            full_name: full,
            email,
            phone: "",
            location: "",
            headline: "",
            profile_completion: 0,
            visible_to_recruiters: false,
          } as ProfileData;
          setProfile(fallbackProfile);
          setSkills([]);
          setEducation([]);
          setWorkExperience([]);
          setSocialLinks({});
          setProfileData({
            id: undefined,
            profile_photo: "",
            candidate: undefined,
            data: {
              profile: fallbackProfile,
              skills: [],
              education: [],
              experience: [],
              socialLinks: {},
            },
          } as any);
        } catch { }
      } else {
        throw error;
      }
    } finally {
      setLoading(false);
    }
  };



  useEffect(() => {
    fetchProfileData();
  }, []);

  const updateProfile = async (updates: Partial<ProfileData>) => {
    if (!profile) return;

    try {
      setUpdating(true);
      const updated = { ...profile, ...updates } as ProfileData;
      setProfile(updated);
      await persistAll({ profile: updated });
      toast.success("Profile updated successfully");
    } catch (error: any) {
      toast.error('Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  // Resolve media URL helper: handles blob URLs, absolute URLs, and server-relative paths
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

  const addSkill = async (skillName: string) => {
    if (!skillName.trim()) return;

    try {
      const newSkillObj: Skill = { id: Date.now().toString(), skill_name: skillName };
      let nextSkills: Skill[] = [...skills, newSkillObj];
      setSkills(prev => {
        const updated = [...prev, newSkillObj];
        nextSkills = updated;
        return updated;
      });
      await persistAll({ skills: nextSkills });
      setNewSkill("");
      toast.success("Skill added successfully");
    } catch (error: any) {
      toast.error('Failed to add skill');
    }
  };

  const removeSkill = async (skillId: string) => {
    try {
      let nextSkills: Skill[] = skills;
      setSkills(prev => {
        const updated = prev.filter(skill => skill.id !== skillId);
        nextSkills = updated;
        return updated;
      });
      await persistAll({ skills: nextSkills });
      toast.success("Skill removed successfully");
    } catch (error: any) {
      toast.error('Failed to remove skill');
    }
  };

  const addEducation = async () => {
    if (!newEdu.degree.trim() || !newEdu.institute.trim() || !newEdu.start_year || !newEdu.end_year) {
      toast.error("Please fill degree, institute, start year, end year");
      return;
    }
    try {
      setSavingEdu(true);
      const edu: Education = {
        id: Date.now().toString(),
        degree: newEdu.degree,
        institute: newEdu.institute,
        start_year: newEdu.start_year,
        end_year: newEdu.end_year,
        cgpa: newEdu.cgpa || undefined,
      };
      let nextEducation: Education[] = [edu, ...education];
      setEducation(prev => {
        const updated = [edu, ...prev];
        nextEducation = updated;
        return updated;
      });
      await persistAll({ education: nextEducation });
      setEduDialogOpen(false);
      setNewEdu({ degree: "", institute: "", start_year: "", end_year: "", cgpa: "" });
      toast.success("Education added");
    } catch (error: any) {
      toast.error('Failed to add education');
    } finally {
      setSavingEdu(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">My Profile</h1>
        <Card className="mt-4">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4 mb-4">
              <Progress value={profile?.profile_completion || 0} className="flex-1" />
              <span className="text-sm font-medium">{profile?.profile_completion || 0}%</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Complete your profile to increase visibility
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="experience">Experience</TabsTrigger>
          <TabsTrigger value="education">Education</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4 mb-6">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={resolveMediaUrl(profileData?.profile_photo)} />
                  <AvatarFallback>{profile?.full_name?.[0] || <User className="h-4 w-4" />}</AvatarFallback>
                </Avatar>
                {/* <Button variant="outline">Change Photo</Button> */}
                <>
                  <input
                    type="file"
                    id="avatar-upload"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUpdatePhoto}
                    disabled={updatingPhoto}
                  />
                  <Button
                    variant="outline"
                    asChild
                    disabled={updatingPhoto}
                  >
                    <label htmlFor="avatar-upload" className="cursor-pointer">
                      {updatingPhoto ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Uploading...
                        </>
                      ) : (
                        'Change Photo'
                      )}
                    </label>
                  </Button>
                </>
              </div>

              <div className="grid gap-4">
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    defaultValue={profile?.full_name}
                    onBlur={(e) => updateProfile({ full_name: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={profile?.email} disabled />
                </div>

                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    defaultValue={profile?.phone}
                    onBlur={(e) => updateProfile({ phone: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    defaultValue={profile?.location}
                    onBlur={(e) => updateProfile({ location: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="headline">Professional Headline</Label>
                  <Input
                    id="headline"
                    placeholder="e.g., Senior Software Engineer"
                    defaultValue={profile?.headline}
                    onBlur={(e) => updateProfile({ headline: e.target.value })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="visibility">Visible to Recruiters</Label>
                  <Switch
                    id="visibility"
                    checked={profile?.visible_to_recruiters}
                    onCheckedChange={(checked) => updateProfile({ visible_to_recruiters: checked })}
                    disabled={updating}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="experience">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Work Experience</CardTitle>
              <Button size="sm" onClick={() => setExpDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Experience
              </Button>
            </CardHeader>
            <Dialog open={expDialogOpen} onOpenChange={setExpDialogOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Experience</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-2">
                  <div className="grid gap-2">
                    <Label htmlFor="exp-role">Role</Label>
                    <Input
                      id="exp-role"
                      value={newExp.role}
                      onChange={(e) => setNewExp((s) => ({ ...s, role: e.target.value }))}
                      placeholder="e.g., Software Engineer"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="exp-company">Company</Label>
                    <Input
                      id="exp-company"
                      value={newExp.company_name}
                      onChange={(e) => setNewExp((s) => ({ ...s, company_name: e.target.value }))}
                      placeholder="Company name"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="exp-start">Start Date</Label>
                      <Input
                        id="exp-start"
                        type="date"
                        value={newExp.start_date}
                        onChange={(e) => setNewExp((s) => ({ ...s, start_date: e.target.value }))}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="exp-end">End Date</Label>
                      <Input
                        id="exp-end"
                        type="date"
                        value={newExp.end_date}
                        onChange={(e) => setNewExp((s) => ({ ...s, end_date: e.target.value }))}
                        disabled={newExp.is_current}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="exp-current"
                      checked={newExp.is_current}
                      onCheckedChange={(checked: boolean) =>
                        setNewExp((s) => ({ ...s, is_current: !!checked }))
                      }
                    />
                    <Label htmlFor="exp-current">I currently work here</Label>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="exp-desc">Description</Label>
                    <Textarea
                      id="exp-desc"
                      value={newExp.description}
                      onChange={(e) => setNewExp((s) => ({ ...s, description: e.target.value }))}
                      placeholder="Describe your responsibilities and achievements"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setExpDialogOpen(false)} disabled={savingExp}>
                    Cancel
                  </Button>
                  <Button onClick={addExperience} disabled={savingExp}>
                    {savingExp ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Saving
                      </>
                    ) : (
                      "Save"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <CardContent>
              {workExperience.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No work experience added yet
                </p>
              ) : (
                <div className="space-y-4">
                  {workExperience.map((exp) => (
                    <Card key={exp.id}>
                      <CardContent className="pt-4">
                        <h3 className="font-semibold">{exp.role}</h3>
                        <p className="text-sm text-muted-foreground">{exp.company_name}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(exp.start_date).toLocaleDateString()} -
                          {exp.is_current ? " Present" : new Date(exp.end_date).toLocaleDateString()}
                        </p>
                        {exp.description && (
                          <p className="text-sm mt-2">{exp.description}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="education">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Education</CardTitle>
              <Button size="sm" onClick={() => setEduDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Education
              </Button>
            </CardHeader>
            <Dialog open={eduDialogOpen} onOpenChange={setEduDialogOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Education</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-2">
                  <div className="grid gap-2">
                    <Label htmlFor="edu-degree">Degree</Label>
                    <Input
                      id="edu-degree"
                      value={newEdu.degree}
                      onChange={(e) => setNewEdu((s) => ({ ...s, degree: e.target.value }))}
                      placeholder="e.g., B.Tech in CSE"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edu-institute">Institute</Label>
                    <Input
                      id="edu-institute"
                      value={newEdu.institute}
                      onChange={(e) => setNewEdu((s) => ({ ...s, institute: e.target.value }))}
                      placeholder="University / College"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="edu-start">Start Year</Label>
                      <Input
                        id="edu-start"
                        type="number"
                        min="1900"
                        max="2100"
                        value={newEdu.start_year}
                        onChange={(e) => setNewEdu((s) => ({ ...s, start_year: e.target.value }))}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="edu-end">End Year</Label>
                      <Input
                        id="edu-end"
                        type="number"
                        min="1900"
                        max="2100"
                        value={newEdu.end_year}
                        onChange={(e) => setNewEdu((s) => ({ ...s, end_year: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edu-cgpa">CGPA (optional)</Label>
                    <Input
                      id="edu-cgpa"
                      value={newEdu.cgpa}
                      onChange={(e) => setNewEdu((s) => ({ ...s, cgpa: e.target.value }))}
                      placeholder="e.g., 8.5/10"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setEduDialogOpen(false)} disabled={savingEdu}>
                    Cancel
                  </Button>
                  <Button onClick={addEducation} disabled={savingEdu}>
                    {savingEdu ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Saving
                      </>
                    ) : (
                      "Save"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <CardContent>
              {education.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No education added yet
                </p>
              ) : (
                <div className="space-y-4">
                  {education.map((edu) => (
                    <Card key={edu.id}>
                      <CardContent className="pt-4">
                        <h3 className="font-semibold">{edu.degree}</h3>
                        <p className="text-sm text-muted-foreground">{edu.institute}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {edu.start_year} - {edu.end_year}
                        </p>
                        {edu.cgpa && (
                          <p className="text-sm mt-1">CGPA: {edu.cgpa}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="skills">
          <Card>
            <CardHeader>
              <CardTitle>Skills & Expertise</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2 mb-4">
                {skills.map((skill) => (
                  <Badge key={skill.id} variant="secondary" className="text-sm py-1 px-3">
                    {skill.skill_name}
                    <button
                      onClick={() => removeSkill(skill.id)}
                      className="ml-2 hover:text-destructive"
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Add a skill..."
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && newSkill.trim()) {
                      addSkill(newSkill);
                    }
                  }}
                />
                <Button
                  onClick={() => addSkill(newSkill)}
                  disabled={!newSkill.trim()}
                >
                  Add
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Profile;
