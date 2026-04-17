import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin, Building2, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import api from "@/api/axios";

export default function Companies() {

  const [allCompanies, setAllCompanies] = useState([]);
  const [filteredCompanies, setFilteredCompanies] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [pageInput, setPageInput] = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    industry: 'all',
    size: 'all',
    location: 'all',
    sortBy: 'name'
  });
  const [isLoading, setIsLoading] = useState(true);
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const itemsPerPage = 10; // Number of items per page
  const navigate = useNavigate();

  // Extract unique locations from companies data
  const extractLocations = (companies: any[]): string[] => {
    const locations = new Set<string>();
    companies.forEach(company => {
      if (company.city_name) locations.add(company.city_name);
      if (company.state_name) locations.add(company.state_name);
      if (company.country_name) locations.add(company.country_name);
    });
    return Array.from(locations).sort();
  };

  // Fetch all companies once on component mount
  useEffect(() => {
    const fetchAllCompanies = async () => {
      setIsLoading(true);
      try {
        const res = await api.get('/account/get-all-companycarrer/');
        const companies = res.data?.companies || [];
        setAllCompanies(companies);
        setLocationOptions(extractLocations(companies));
      } catch (err) {
        console.error('Error fetching companies:', err);
        setAllCompanies([]);
        setLocationOptions([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllCompanies();
  }, []);

  // Apply filters and search to the companies
  useEffect(() => {
    if (!allCompanies.length) {
      setFilteredCompanies([]);
      setTotalItems(0);
      setTotalPages(1);
      return;
    }

    let result = [...allCompanies];

    // Apply search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(company => 
        company.name?.toLowerCase().includes(query) ||
        company.industry?.toLowerCase().includes(query) ||
        company.city_name?.toLowerCase().includes(query) ||
        company.state_name?.toLowerCase().includes(query) ||
        company.country_name?.toLowerCase().includes(query)
      );
    }

    // Apply filters
    if (filters.industry !== 'all') {
      result = result.filter(company => company.industry === filters.industry);
    }
    
    if (filters.size !== 'all') {
      // Assuming size is stored as a string like '1-100', '100-500', etc.
      result = result.filter(company => company.size === filters.size);
    }
    
    if (filters.location !== 'all') {
      result = result.filter(company => 
        company.city_name === filters.location ||
        company.state_name === filters.location ||
        company.country_name === filters.location
      );
    }

    // Apply sorting
    result.sort((a, b) => {
      switch (filters.sortBy) {
        case 'name':
          return a.name?.localeCompare(b.name);
        case '-name':
          return b.name?.localeCompare(a.name);
        case '-jobs_count':
          return (b.jobs_count || 0) - (a.jobs_count || 0);
        case 'size':
          return (a.size || '').localeCompare(b.size || '');
        case '-size':
          return (b.size || '').localeCompare(a.size || '');
        default:
          return 0;
      }
    });

    // Update pagination
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedResult = result.slice(startIndex, startIndex + itemsPerPage);
    
    setFilteredCompanies(paginatedResult);
    setTotalItems(result.length);
    setTotalPages(Math.ceil(result.length / itemsPerPage));
  }, [allCompanies, currentPage, searchQuery, filters]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1); // Reset to first page on new search
  };

  const handleFilterChange = (filterName: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const resetFilters = () => {
    setFilters({
      industry: 'all',
      size: 'all',
      location: 'all',
      sortBy: 'name'
    });
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      setPageInput(''); // Clear the input when changing pages
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePageInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && pageInput) {
      const pageNum = parseInt(pageInput);
      if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
        handlePageChange(pageNum);
      } else {
        setPageInput(''); // Clear invalid input
      }
    }
  };

  const renderPageNumbers = () => {
    const pageNumbers = [];
    const maxVisiblePages = 5; // Maximum number of page buttons to show
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(
        <Button
          key={i}
          variant={i === currentPage ? 'default' : 'outline'}
          size="sm"
          onClick={() => handlePageChange(i)}
          className={i === currentPage ? 'bg-primary text-white' : ''}
        >
          {i}
        </Button>
      );
    }

    return pageNumbers;
  };

  // const companies = [
  //   {
  //     id: 1,
  //     name: "TechCorp Solutions",
  //     logo: "🏢",
  //     tagline: "Building the future of technology",
  //     industry: "Technology",
  //     size: "1000-5000",
  //     location: "Bangalore, Karnataka",
  //     jobs: 45,
  //   },
  // ];

  return (
    <div className="min-h-screen bg-accent">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Explore Top Companies</h1>
          <p className="text-muted-foreground">
            Discover leading companies hiring talented professionals
          </p>
        </div>

        {/* Search Bar */}
        <Card className="mb-6 shadow-soft">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              {/* <form onSubmit={handleSearch} className="flex-1 flex"> */}
                <div className="flex-1 flex items-center px-3 border rounded-lg w-full sm:w-auto">
                  <Search className="h-5 w-5 text-muted-foreground mr-2" />
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search companies by name, industry, or location..."
                    className="border-0 focus-visible:ring-0 text-sm sm:text-base"
                  />
                </div>
                <Button 
                  type="submit"
                  className="bg-primary hover:bg-primary-hover w-full sm:w-auto flex-1 sm:flex-none sm:ml-2 mt-2 sm:mt-0"
                  disabled={isLoading}
                  onClick={handleSearch}
                >
                  {isLoading ? (
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span className="hidden sm:inline">Search</span>
                      <Search className="h-4 w-4 sm:hidden" />
                    </>
                  )}
                </Button>
              {/* </form> */}
              <div className="flex gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  className="sm:hidden flex items-center justify-center gap-1 w-full"
                  size="lg"
                  onClick={() => setShowFilters(!showFilters)}
                >
                   <Filter className="h-4 w-4 mr-2" />
                Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-6">
          {/* Mobile Filter Overlay */}
          <div 
            className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 ${
              showFilters ? 'opacity-100 visible' : 'opacity-0 invisible'
            } md:hidden`}
            onClick={() => setShowFilters(false)}
          ></div>
          
          {/* Filters Sidebar */}
          <div 
            className={`fixed z-50 inset-y-0 left-0 w-72 bg-white sm:bg-transparent p-4 overflow-y-auto transition-transform duration-300 ease-in-out transform md:static md:z-auto md:translate-x-0 ${
              showFilters ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
            } md:block`}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold">Filters</h2>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setShowFilters(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
                <span className="sr-only">Close filters</span>
              </Button>
            </div>
            <div className="space-y-6">
              <Card className="shadow-soft">
                <CardContent className="p-4 space-y-4">
                  <div>
                    <Label className="font-semibold mb-2 block">Industry</Label>
                    <Select
                      value={filters.industry}
                      onValueChange={(value) => handleFilterChange('industry', value)}
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue placeholder="All industries" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Industries</SelectItem>
                        <SelectItem value="Technology">Technology</SelectItem>
                        <SelectItem value="Finance">Finance</SelectItem>
                        <SelectItem value="Education">Education</SelectItem>
                        <SelectItem value="Healthcare">Healthcare</SelectItem>
                        <SelectItem value="Design">Design</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="font-semibold mb-2 block">Company Size</Label>
                    <Select
                      value={filters.size}
                      onValueChange={(value) => handleFilterChange('size', value)}
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue placeholder="Any size" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Any Size</SelectItem>
                        <SelectItem value="1-100">1-100</SelectItem>
                        <SelectItem value="100-500">100-500</SelectItem>
                        <SelectItem value="500-1000">500-1000</SelectItem>
                        <SelectItem value="1000+">1000+</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="font-semibold mb-2 block">Location</Label>
                    <Select
                      value={filters.location}
                      onValueChange={(value) => handleFilterChange('location', value)}
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue placeholder="All locations" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Locations</SelectItem>
                        {locationOptions.map(location => (
                          <SelectItem key={location} value={location}>
                            {location}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button 
                    variant="outline" 
                    className="w-full text-sm"
                    onClick={resetFilters}
                  >
                    Reset Filters
                  </Button>
                  
                  <Button 
                    className="w-full md:hidden"
                    onClick={() => setShowFilters(false)}
                  >
                    Show Results
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Companies Grid */}
          <div className="flex-1 lg:ml-4">
            <div className="flex justify-between items-center mb-6">
              <p className="text-muted-foreground">
                Showing {totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}-{Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} companies
              </p>
              <Select 
                value={filters.sortBy}
                onValueChange={(value) => handleFilterChange('sortBy', value)}
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Company Name (A-Z)</SelectItem>
                  <SelectItem value="-name">Company Name (Z-A)</SelectItem>
                  <SelectItem value="-jobs_count">Most Jobs</SelectItem>
                  <SelectItem value="-size">Company Size (Largest)</SelectItem>
                  <SelectItem value="size">Company Size (Smallest)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
              </div>
            ) : filteredCompanies?.length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium text-foreground">No companies found</h3>
                <p className="text-muted-foreground mt-2">
                  {searchQuery || Object.values(filters).some(f => f !== 'all' && f !== 'name') 
                    ? 'Try adjusting your search or filter criteria' 
                    : 'There are currently no companies listed'}
                </p>
                {(searchQuery || Object.values(filters).some(f => f !== 'all' && f !== 'name')) && (
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={resetFilters}
                  >
                    Clear all filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCompanies.map((company) => (
                <Card
                  key={company.id}
                  className="hover:shadow-soft transition-smooth cursor-pointer"
                  onClick={() => navigate(`/company/${company.id}`)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center h-14">
                        {company.logo ? (
                          <img
                            src={company.logo}
                            alt={company.name}
                            className="h-12 w-12 object-contain rounded-full border bg-white"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center text-2xl">
                            {company.name ? company.name.charAt(0) : "?"}
                          </div>
                        )}
                      </div>
                      <Badge variant="secondary">{company.jobs_count} jobs</Badge>
                    </div>
                    <h3 className="font-semibold text-xl mb-2 line-clamp-1">
                      {company.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {company.description || ''}
                    </p>
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Building2 className="h-4 w-4 mr-2" />
                        {(company.industry ? company.industry + ' • ' : '') +
                          (company.size ? company.size + ' employees' : '')}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4 mr-2" />
                        {(company.city_name || '') + (company.state_name ? ', ' + company.state_name : '') + (company.country_name ? ', ' + company.country_name : '')}
                      </div>
                    </div>
                    <Button className="w-full bg-primary hover:bg-primary-hover">
                      View Jobs
                    </Button>
                  </CardContent>
                </Card>
                ))}
              </div>
            )}

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-8">
              <div className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} companies
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  {renderPageNumbers()}
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages || totalPages === 0}
                  >
                    Next
                  </Button>
                </div>
                {totalPages > 5 && (
                  <div className="flex items-center gap-2 text-sm">
                    <span>Go to page:</span>
                    <input
                      type="number"
                      min="1"
                      max={totalPages}
                      value={pageInput}
                      onChange={(e) => setPageInput(e.target.value)}
                      onKeyDown={handlePageInput}
                      className="w-16 px-2 py-1 border rounded text-center"
                      placeholder={currentPage.toString()}
                      aria-label="Page number"
                    />
                    <span>of {totalPages}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
