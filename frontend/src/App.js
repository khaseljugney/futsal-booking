import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar } from './components/ui/calendar';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui/dialog';
import { Badge } from './components/ui/badge';
import { Alert, AlertDescription } from './components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { MapPin, Clock, DollarSign, Phone, Mail, User, Calendar as CalendarIcon, CheckCircle } from 'lucide-react';
import './App.css';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Home Page Component
function HomePage() {
  const [grounds, setGrounds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGrounds();
  }, []);

  const fetchGrounds = async () => {
    try {
      const response = await fetch(`${API_URL}/api/grounds`);
      const data = await response.json();
      setGrounds(data);
    } catch (error) {
      console.error('Error fetching grounds:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-pulse text-green-600 text-xl">Loading grounds...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50">
      <Header />
      
      {/* Hero Section */}
      <section className="relative py-20 px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
            Book Your Perfect
            <span className="text-green-600 block">Futsal Ground</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Find and book premium futsal grounds in your area. Easy booking, instant confirmation, and unbeatable facilities.
          </p>
          <div className="flex justify-center gap-4">
            <Button size="lg" className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg">
              <CalendarIcon className="mr-2 h-5 w-5" />
              Book Now
            </Button>
          </div>
        </div>
      </section>

      {/* Grounds Grid */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Available Futsal Grounds
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {grounds.map((ground) => (
              <Card key={ground.id} className="overflow-hidden hover:shadow-xl transition-shadow duration-300 bg-white border-0 shadow-lg">
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={ground.image}
                    alt={ground.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-green-500 hover:bg-green-600 text-white">
                      Available
                    </Badge>
                  </div>
                </div>
                
                <CardContent className="p-6">
                  <CardTitle className="text-xl font-bold text-gray-900 mb-2">
                    {ground.name}
                  </CardTitle>
                  
                  <div className="flex items-center text-gray-600 mb-3">
                    <MapPin className="h-4 w-4 mr-2 text-green-500" />
                    <span className="text-sm">{ground.location}</span>
                  </div>
                  
                  <CardDescription className="text-gray-600 mb-4 line-clamp-2">
                    {ground.description}
                  </CardDescription>
                  
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center text-gray-700">
                      <Clock className="h-4 w-4 mr-2 text-green-500" />
                      <span className="text-sm font-medium">
                        {ground.time_slots.length} slots available
                      </span>
                    </div>
                    <div className="flex items-center text-green-600 font-bold">
                      <DollarSign className="h-4 w-4 mr-1" />
                      <span>From ${Math.min(...ground.time_slots.map(slot => slot.price))}</span>
                    </div>
                  </div>
                  
                  <Link to={`/book/${ground.id}`}>
                    <Button className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2">
                      Book Now 
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
      
      <Footer />
    </div>
  );
}

// Booking Page Component
function BookingPage() {
  const { groundId } = useParams();
  const navigate = useNavigate();
  const [ground, setGround] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [userDetails, setUserDetails] = useState({
    user_name: '',
    user_phone: '',
    user_email: ''
  });
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchGroundDetails();
  }, [groundId]);

  useEffect(() => {
    if (selectedDate && ground) {
      fetchAvailableSlots();
    }
  }, [selectedDate, ground]);

  const fetchGroundDetails = async () => {
    try {
      const response = await fetch(`${API_URL}/api/grounds/${groundId}`);
      if (response.ok) {
        const data = await response.json();
        setGround(data);
      } else {
        setError('Ground not found');
      }
    } catch (error) {
      console.error('Error fetching ground details:', error);
      setError('Error loading ground details');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableSlots = async () => {
    if (!selectedDate) return;
    
    setLoadingSlots(true);
    try {
      const dateStr = selectedDate.toISOString().split('T')[0];
      const response = await fetch(`${API_URL}/api/grounds/${groundId}/availability/${dateStr}`);
      const data = await response.json();
      setAvailableSlots(data.slots || []);
    } catch (error) {
      console.error('Error fetching available slots:', error);
      setError('Error loading available slots');
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleSlotSelect = (slot) => {
    if (slot.is_available) {
      setSelectedSlot(slot);
    }
  };

  const handleBooking = async () => {
    if (!selectedDate || !selectedSlot || !userDetails.user_name || !userDetails.user_phone || !userDetails.user_email) {
      setError('Please fill in all required fields');
      return;
    }

    setBooking(true);
    setError('');

    try {
      const bookingData = {
        ...userDetails,
        ground_id: groundId,
        date: selectedDate.toISOString().split('T')[0],
        time_slot: selectedSlot.time
      };

      const response = await fetch(`${API_URL}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bookingData),
      });

      const result = await response.json();

      if (response.ok) {
        setBookingResult(result);
        setShowConfirmation(true);
        // Refresh available slots
        fetchAvailableSlots();
      } else {
        setError(result.detail || 'Booking failed');
      }
    } catch (error) {
      console.error('Error creating booking:', error);
      setError('Error creating booking. Please try again.');
    } finally {
      setBooking(false);
    }
  };

  const disabledDays = {
    before: new Date()
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-pulse text-green-600 text-xl">Loading ground details...</div>
        </div>
      </div>
    );
  }

  if (error && !ground) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <Alert className="max-w-md border-red-200 bg-red-50">
            <AlertDescription className="text-red-700">{error}</AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50">
      <Header />
      
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Ground Header */}
        <div className="mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <img
                src={ground?.image}
                alt={ground?.name}
                className="w-full h-80 object-cover rounded-lg shadow-lg"
              />
            </div>
            <div className="flex flex-col justify-center">
              <h1 className="text-4xl font-bold text-gray-900 mb-4">{ground?.name}</h1>
              <div className="flex items-center text-gray-600 mb-4">
                <MapPin className="h-5 w-5 mr-2 text-green-500" />
                <span className="text-lg">{ground?.location}</span>
              </div>
              <p className="text-gray-700 text-lg leading-relaxed">{ground?.description}</p>
            </div>
          </div>
        </div>

        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertDescription className="text-red-700">{error}</AlertDescription>
          </Alert>
        )}

        {/* Booking Form */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Calendar and Slots */}
          <Card className="bg-white shadow-lg border-0">
            <CardHeader>
              <CardTitle className="text-2xl text-gray-900">Select Date & Time</CardTitle>
              <CardDescription>Choose your preferred date and time slot</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <Label className="text-lg font-semibold text-gray-700 mb-3 block">Select Date</Label>
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    disabled={disabledDays}
                    className="rounded-md border border-gray-200"
                  />
                </div>

                {selectedDate && (
                  <div>
                    <Label className="text-lg font-semibold text-gray-700 mb-3 block">
                      Available Time Slots for {selectedDate.toDateString()}
                    </Label>
                    
                    {loadingSlots ? (
                      <div className="text-center py-8">
                        <div className="animate-pulse text-green-600">Loading available slots...</div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {availableSlots.map((slot) => (
                          <Button
                            key={slot.time}
                            variant={selectedSlot?.time === slot.time ? "default" : "outline"}
                            disabled={!slot.is_available}
                            onClick={() => handleSlotSelect(slot)}
                            className={`p-4 h-auto flex flex-col items-center justify-center ${
                              selectedSlot?.time === slot.time 
                                ? 'bg-green-600 hover:bg-green-700 text-white' 
                                : slot.is_available 
                                  ? 'hover:bg-green-50 border-green-200' 
                                  : 'opacity-50 cursor-not-allowed bg-gray-100'
                            }`}
                          >
                            <Clock className="h-4 w-4 mb-1" />
                            <span className="font-semibold">{slot.time}</span>
                            <span className="text-sm">${slot.price}</span>
                            {!slot.is_available && (
                              <span className="text-xs text-red-500 mt-1">Booked</span>
                            )}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* User Details Form */}
          <Card className="bg-white shadow-lg border-0">
            <CardHeader>
              <CardTitle className="text-2xl text-gray-900">Your Details</CardTitle>
              <CardDescription>Please provide your contact information</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <Label htmlFor="name" className="text-sm font-semibold text-gray-700">
                    <User className="inline h-4 w-4 mr-2" />
                    Full Name *
                  </Label>
                  <Input
                    id="name"
                    value={userDetails.user_name}
                    onChange={(e) => setUserDetails({...userDetails, user_name: e.target.value})}
                    placeholder="Enter your full name"
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="phone" className="text-sm font-semibold text-gray-700">
                    <Phone className="inline h-4 w-4 mr-2" />
                    Phone Number *
                  </Label>
                  <Input
                    id="phone"
                    value={userDetails.user_phone}
                    onChange={(e) => setUserDetails({...userDetails, user_phone: e.target.value})}
                    placeholder="Enter your phone number"
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="email" className="text-sm font-semibold text-gray-700">
                    <Mail className="inline h-4 w-4 mr-2" />
                    Email Address *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={userDetails.user_email}
                    onChange={(e) => setUserDetails({...userDetails, user_email: e.target.value})}
                    placeholder="Enter your email address"
                    className="mt-2"
                  />
                </div>

                {/* Booking Summary */}
                {selectedDate && selectedSlot && (
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <h3 className="font-semibold text-green-800 mb-2">Booking Summary</h3>
                    <div className="space-y-1 text-sm text-green-700">
                      <p><strong>Ground:</strong> {ground?.name}</p>
                      <p><strong>Date:</strong> {selectedDate.toDateString()}</p>
                      <p><strong>Time:</strong> {selectedSlot.time}</p>
                      <p><strong>Price:</strong> ${selectedSlot.price}</p>
                    </div>
                  </div>
                )}

                <Button
                  onClick={handleBooking}
                  disabled={!selectedDate || !selectedSlot || !userDetails.user_name || !userDetails.user_phone || !userDetails.user_email || booking}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 text-lg"
                >
                  {booking ? 'Processing...' : `Confirm Booking ${selectedSlot ? `- $${selectedSlot.price}` : ''}`}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-green-600">
              <CheckCircle className="h-6 w-6 mr-2" />
              Booking Confirmed!
            </DialogTitle>
            <DialogDescription className="space-y-3 pt-4">
              <p className="text-gray-700">Your booking has been confirmed successfully.</p>
              
              {bookingResult && (
                <div className="bg-green-50 p-4 rounded-lg space-y-2 text-sm">
                  <p><strong>Booking ID:</strong> {bookingResult.booking_id}</p>
                  <p><strong>Ground:</strong> {bookingResult.ground_name}</p>
                  <p><strong>Date:</strong> {bookingResult.date}</p>
                  <p><strong>Time:</strong> {bookingResult.time_slot}</p>
                </div>
              )}
              
              <div className="pt-4 space-y-2">
                <Button 
                  onClick={() => navigate('/')} 
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  Back to Home
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowConfirmation(false)}
                  className="w-full"
                >
                  Close
                </Button>
              </div>
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}

// Admin Dashboard Component
function AdminDashboard() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [token, setToken] = useState(localStorage.getItem('adminToken'));
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [grounds, setGrounds] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('bookings');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      setIsLoggedIn(true);
      fetchAdminData();
    }
  }, [token]);

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${API_URL}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginData),
      });

      const data = await response.json();
      
      if (response.ok) {
        localStorage.setItem('adminToken', data.access_token);
        setToken(data.access_token);
        setIsLoggedIn(true);
      } else {
        setError(data.detail || 'Login failed');
      }
    } catch (error) {
      setError('Login error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAdminData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [groundsRes, bookingsRes] = await Promise.all([
        fetch(`${API_URL}/api/admin/grounds`, { headers }),
        fetch(`${API_URL}/api/admin/bookings`, { headers })
      ]);

      if (groundsRes.ok) {
        const groundsData = await groundsRes.json();
        setGrounds(groundsData);
      }

      if (bookingsRes.ok) {
        const bookingsData = await bookingsRes.json();
        setBookings(bookingsData);
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    setToken(null);
    setIsLoggedIn(false);
    setGrounds([]);
    setBookings([]);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50">
        <Header />
        <div className="flex items-center justify-center min-h-[80vh]">
          <Card className="w-full max-w-md bg-white shadow-xl border-0">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl text-gray-900">Admin Login</CardTitle>
              <CardDescription>Access the admin dashboard</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <Alert className="border-red-200 bg-red-50">
                  <AlertDescription className="text-red-700">{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={loginData.username}
                    onChange={(e) => setLoginData({...loginData, username: e.target.value})}
                    placeholder="Enter username"
                  />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={loginData.password}
                    onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                    placeholder="Enter password"
                  />
                </div>
                <Button 
                  onClick={handleLogin} 
                  disabled={loading || !loginData.username || !loginData.password}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {loading ? 'Logging in...' : 'Login'}
                </Button>
              </div>
              
              <div className="text-sm text-gray-600 text-center">
                <p>Demo credentials:</p>
                <p>Username: admin1, Password: admin123</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <Button onClick={handleLogout} variant="outline">
            Logout
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="bookings">Bookings</TabsTrigger>
            <TabsTrigger value="grounds">My Grounds</TabsTrigger>
          </TabsList>
          
          <TabsContent value="bookings" className="mt-6">
            <Card className="bg-white shadow-lg border-0">
              <CardHeader>
                <CardTitle>All Bookings</CardTitle>
                <CardDescription>View all bookings across all grounds</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3">Customer</th>
                        <th className="text-left p-3">Ground</th>
                        <th className="text-left p-3">Date</th>
                        <th className="text-left p-3">Time</th>
                        <th className="text-left p-3">Contact</th>
                        <th className="text-left p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map((booking) => (
                        <tr key={booking.id} className="border-b hover:bg-gray-50">
                          <td className="p-3">{booking.user_name}</td>
                          <td className="p-3">{booking.ground_name}</td>
                          <td className="p-3">{booking.date}</td>
                          <td className="p-3">{booking.time_slot}</td>
                          <td className="p-3">
                            <div className="text-sm">
                              <div>{booking.user_phone}</div>
                              <div className="text-gray-500">{booking.user_email}</div>
                            </div>
                          </td>
                          <td className="p-3">
                            <Badge className="bg-green-100 text-green-800">
                              {booking.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="grounds" className="mt-6">
            <Card className="bg-white shadow-lg border-0">
              <CardHeader>
                <CardTitle>My Grounds</CardTitle>
                <CardDescription>Manage your futsal grounds</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {grounds.map((ground) => (
                    <Card key={ground.id} className="border shadow-sm">
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={ground.image}
                          alt={ground.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-bold text-lg mb-2">{ground.name}</h3>
                        <p className="text-gray-600 text-sm mb-3">{ground.location}</p>
                        <div className="space-y-2">
                          <p className="text-sm">
                            <strong>Time Slots:</strong> {ground.time_slots.length}
                          </p>
                          <p className="text-sm">
                            <strong>Price Range:</strong> $
                            {Math.min(...ground.time_slots.map(slot => slot.price))} - $
                            {Math.max(...ground.time_slots.map(slot => slot.price))}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Header Component
function Header() {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">F</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">FutsalBook</span>
          </Link>
          
          <nav className="hidden md:flex space-x-8">
            <Link to="/" className="text-gray-700 hover:text-green-600 font-medium transition-colors">
              Home
            </Link>
            <Link to="/admin" className="text-gray-700 hover:text-green-600 font-medium transition-colors">
              Admin
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}

// Footer Component
function Footer() {
  return (
    <footer className="bg-gray-900 text-white py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">F</span>
              </div>
              <span className="text-xl font-bold">FutsalBook</span>
            </div>
            <p className="text-gray-400">
              The best platform to book futsal grounds in your area. Easy, fast, and reliable.
            </p>
          </div>
          
          <div>
            <h3 className="font-semibold mb-4">Quick Links</h3>
            <div className="space-y-2">
              <Link to="/" className="block text-gray-400 hover:text-white transition-colors">
                Home
              </Link>
              <Link to="/admin" className="block text-gray-400 hover:text-white transition-colors">
                Admin Panel
              </Link>
            </div>
          </div>
          
          <div>
            <h3 className="font-semibold mb-4">Support</h3>
            <div className="space-y-2">
              <a href="#" className="block text-gray-400 hover:text-white transition-colors">
                Help Center
              </a>
              <a href="#" className="block text-gray-400 hover:text-white transition-colors">
                Contact Us
              </a>
            </div>
          </div>
          
          <div>
            <h3 className="font-semibold mb-4">Contact</h3>
            <div className="space-y-2 text-gray-400">
              <p>📞 +1 234 567 890</p>
              <p>✉️ info@futsalbook.com</p>
              <p>📍 Sports District, City</p>
            </div>
          </div>
        </div>
        
        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
          <p>&copy; 2025 FutsalBook. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

// Main App Component
function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/book/:groundId" element={<BookingPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;