import { Linkedin, Twitter, Facebook, Mail, Phone, MapPin, Clock } from "lucide-react";
import logo from "@/assets/logo.png";

interface IframeFooterProps {
  companyName?: string;
  companyWebsite?: string;
  companyLogo?: string;
  companyEmail?: string;
  companyPhone?: string;
  companyAddress?: string;
  workingHours?: string;
  className?: string;
  companyLinkedin?: string;
  companyTwitter?: string;
  companyFacebook?: string;
}

export const IframeFooter: React.FC<IframeFooterProps> = ({
  companyName = "Edjobster",
  companyWebsite = "https://edjobster.com",
  companyLogo = logo,
  companyEmail = "",
  companyPhone = "",
  companyAddress = "",
  workingHours = "",
  className = "",
  companyLinkedin = "",
  companyTwitter = "",
  companyFacebook = ""
}) => {
  const currentYear = new Date().getFullYear();
  const isEdjobster = companyName === "Edjobster";

  return (
    <footer className={`bg-gray-100 text-gray-800 mt-20 ${className}`}>
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* About Column */}
          <div>
            {companyWebsite ? (
              <a href={companyWebsite} target="_blank" rel="noopener noreferrer" aria-label={`${companyName} website`}>
                <img
                  src={companyLogo}
                  alt={companyName}
                  className={`h-8 w-auto mb-4 ${isEdjobster ? 'brightness-0 invert' : ''}`}
                />
              </a>
            ) : (
              <img
                src={companyLogo}
                alt={companyName}
                className={`h-8 w-auto mb-4 ${isEdjobster ? 'brightness-0 invert' : ''}`}
              />
            )}
            <p className="text-sm text-gray-600">
              {isEdjobster
                ? "AI-powered career platform connecting talented candidates with leading companies worldwide."
                : `Career opportunities at ${companyName}`}
            </p>
          </div>

          {/* Resources */}
          {/* <div>
            <h3 className="font-semibold mb-4">Resources</h3>
            <ul className="space-y-2 text-sm opacity-90">
              <li><a href="/jobs" className="hover:opacity-80 transition-base">Browse Jobs</a></li>
              <li><a href="/companies" className="hover:opacity-80 transition-base">Companies</a></li>
              <li><a href="#" className="hover:opacity-80 transition-base">Career Advice</a></li>
              <li><a href="#" className="hover:opacity-80 transition-base">Blog</a></li>
            </ul>
          </div> */}

          {/* Contact Information */}
          <div>
            <h3 className="font-semibold text-lg mb-4 text-gray-900">Contact Us</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              {companyEmail && (
                <li className="flex items-start">
                  <Mail className="h-5 w-5 mr-3 mt-0.5 flex-shrink-0 text-gray-500" />
                  <div>
                    {/* <p className="font-medium">Email Us</p> */}
                    <a href={`mailto:${companyEmail}`} className="text-gray-600 hover:text-gray-900 transition-base block">{companyEmail}</a>
                  </div>
                </li>
              )}
              {companyPhone && (
                <li className="flex items-start">
                  <Phone className="h-5 w-5 mr-3 mt-0.5 flex-shrink-0 text-gray-500" />
                  <div>
                    {/* <p className="font-medium">Call Us</p> */}
                    <a href={`tel:${companyPhone.replace(/\D/g, '')}`} className="text-gray-600 hover:text-gray-900 transition-base block">{companyPhone}</a>
                    {/* <p className="text-xs opacity-80 mt-1">Mon-Fri, 9am-6pm EST</p> */}
                  </div>
                </li>
              )}
              {companyAddress && (
                <li className="flex items-start">
                  <MapPin className="h-5 w-5 mr-3 mt-0.5 flex-shrink-0 text-gray-500" />
                  <div>
                    {/* <p className="font-medium">Visit Us</p> */}
                    <p className="text-gray-600 whitespace-pre-line">{companyAddress}</p>
                  </div>
                </li>
              )}
              {/* <li className="flex items-start">
                <Clock className="h-5 w-5 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Working Hours</p>
                  <p className="opacity-90" dangerouslySetInnerHTML={{ __html: workingHours }} />
                </div>
              </li> */}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-4 text-gray-900">Connect With Us</h3>
            {(companyLinkedin || companyTwitter || companyFacebook || companyEmail) ? (
              <div className="flex gap-5">
                {companyLinkedin && (
                  <a href={companyLinkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="text-gray-600 hover:text-gray-900 transition-base">
                    <Linkedin className="h-5 w-5" />
                  </a>
                )}
                {companyTwitter && (
                  <a href={companyTwitter} target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="text-gray-600 hover:text-gray-900 transition-base">
                    <Twitter className="h-5 w-5" />
                  </a>
                )}
                {companyFacebook && (
                  <a href={companyFacebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-gray-600 hover:text-gray-900 transition-base">
                    <Facebook className="h-5 w-5" />
                  </a>
                )}
                {companyEmail && (
                  <a href={`mailto:${companyEmail}`} aria-label="Email" className="text-gray-600 hover:text-gray-900 transition-base">
                    <Mail className="h-5 w-5" />
                  </a>
                )}
              </div>
            ) : null}
          </div>
          {/* Legal */}
          {/* <div>
            <h3 className="font-semibold mb-4">Legal</h3>
            <ul className="space-y-2 text-sm opacity-90">
              <li><a href="#" className="hover:opacity-80 transition-base">Privacy Policy</a></li>
              <li><a href="#" className="hover:opacity-80 transition-base">Terms of Service</a></li>
              <li><a href="#" className="hover:opacity-80 transition-base">Cookie Policy</a></li>
              <li><a href="#" className="hover:opacity-80 transition-base">Sitemap</a></li>
            </ul>
          </div> */}
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-200 pt-6 text-center text-sm text-gray-600">
          <p>
            &copy; {currentYear} {companyName}. All rights reserved.{" "}
            {!isEdjobster && (
              <span>Powered by{" "}
                <a
                  href="https://edjobster.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Edjobster
                </a>
              </span>
            )}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default IframeFooter;
