import requests
import sys
import json
from datetime import datetime, timedelta

class FutsalAPITester:
    def __init__(self, base_url="https://futsal-slots.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.ground_id = None
        self.booking_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, list) and len(response_data) > 0:
                        print(f"   Response: Found {len(response_data)} items")
                    elif isinstance(response_data, dict):
                        print(f"   Response keys: {list(response_data.keys())}")
                except:
                    print(f"   Response: {response.text[:100]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")

            return success, response.json() if response.text else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root endpoint"""
        return self.run_test("Root Endpoint", "GET", "", 200)

    def test_get_all_grounds(self):
        """Test getting all grounds"""
        success, response = self.run_test("Get All Grounds", "GET", "api/grounds", 200)
        if success and response:
            if len(response) > 0:
                self.ground_id = response[0].get('id')
                print(f"   Found {len(response)} grounds, using ground_id: {self.ground_id}")
            else:
                print("   Warning: No grounds found")
        return success

    def test_get_ground_details(self):
        """Test getting specific ground details"""
        if not self.ground_id:
            print("❌ Skipped - No ground_id available")
            return False
        
        return self.run_test(
            "Get Ground Details", 
            "GET", 
            f"api/grounds/{self.ground_id}", 
            200
        )[0]

    def test_get_availability(self):
        """Test getting ground availability"""
        if not self.ground_id:
            print("❌ Skipped - No ground_id available")
            return False
        
        # Test with today's date
        today = datetime.now().strftime('%Y-%m-%d')
        return self.run_test(
            "Get Ground Availability", 
            "GET", 
            f"api/grounds/{self.ground_id}/availability/{today}", 
            200
        )[0]

    def test_create_booking(self):
        """Test creating a booking"""
        if not self.ground_id:
            print("❌ Skipped - No ground_id available")
            return False

        # Use tomorrow's date to avoid conflicts
        tomorrow = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
        
        booking_data = {
            "user_name": "Test User",
            "user_phone": "+1234567890",
            "user_email": "test@example.com",
            "ground_id": self.ground_id,
            "date": tomorrow,
            "time_slot": "09:00-10:00"  # Assuming this slot exists
        }

        success, response = self.run_test(
            "Create Booking", 
            "POST", 
            "api/bookings", 
            200, 
            data=booking_data
        )
        
        if success and response:
            self.booking_id = response.get('booking_id')
            print(f"   Created booking with ID: {self.booking_id}")
        
        return success

    def test_duplicate_booking(self):
        """Test creating duplicate booking (should fail)"""
        if not self.ground_id:
            print("❌ Skipped - No ground_id available")
            return False

        # Use same data as previous booking
        tomorrow = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
        
        booking_data = {
            "user_name": "Another User",
            "user_phone": "+0987654321",
            "user_email": "another@example.com",
            "ground_id": self.ground_id,
            "date": tomorrow,
            "time_slot": "09:00-10:00"  # Same slot as before
        }

        return self.run_test(
            "Duplicate Booking (Should Fail)", 
            "POST", 
            "api/bookings", 
            409,  # Conflict expected
            data=booking_data
        )[0]

    def test_admin_login(self):
        """Test admin login"""
        login_data = {
            "username": "admin1",
            "password": "admin123"
        }

        success, response = self.run_test(
            "Admin Login", 
            "POST", 
            "api/admin/login", 
            200, 
            data=login_data
        )
        
        if success and response:
            self.token = response.get('access_token')
            print(f"   Received token: {self.token[:20]}..." if self.token else "   No token received")
        
        return success

    def test_admin_login_invalid(self):
        """Test admin login with invalid credentials"""
        login_data = {
            "username": "invalid",
            "password": "wrong"
        }

        return self.run_test(
            "Admin Login Invalid (Should Fail)", 
            "POST", 
            "api/admin/login", 
            401,  # Unauthorized expected
            data=login_data
        )[0]

    def test_get_admin_bookings(self):
        """Test getting admin bookings"""
        if not self.token:
            print("❌ Skipped - No admin token available")
            return False

        return self.run_test(
            "Get Admin Bookings", 
            "GET", 
            "api/admin/bookings", 
            200
        )[0]

    def test_get_admin_grounds(self):
        """Test getting admin grounds"""
        if not self.token:
            print("❌ Skipped - No admin token available")
            return False

        return self.run_test(
            "Get Admin Grounds", 
            "GET", 
            "api/admin/grounds", 
            200
        )[0]

    def test_invalid_ground_id(self):
        """Test with invalid ground ID"""
        return self.run_test(
            "Invalid Ground ID (Should Fail)", 
            "GET", 
            "api/grounds/invalid-id", 
            404  # Not found expected
        )[0]

    def test_invalid_booking_data(self):
        """Test booking with invalid data"""
        invalid_booking = {
            "user_name": "",  # Empty name
            "user_phone": "invalid",
            "user_email": "not-an-email",
            "ground_id": "invalid-id",
            "date": "invalid-date",
            "time_slot": "invalid-slot"
        }

        return self.run_test(
            "Invalid Booking Data (Should Fail)", 
            "POST", 
            "api/bookings", 
            422,  # Validation error expected
            data=invalid_booking
        )[0]

def main():
    print("🚀 Starting Futsal Booking API Tests")
    print("=" * 50)
    
    tester = FutsalAPITester()
    
    # Test sequence
    test_functions = [
        tester.test_root_endpoint,
        tester.test_get_all_grounds,
        tester.test_get_ground_details,
        tester.test_get_availability,
        tester.test_invalid_ground_id,
        tester.test_create_booking,
        tester.test_duplicate_booking,
        tester.test_invalid_booking_data,
        tester.test_admin_login_invalid,
        tester.test_admin_login,
        tester.test_get_admin_bookings,
        tester.test_get_admin_grounds,
    ]
    
    # Run all tests
    for test_func in test_functions:
        try:
            test_func()
        except Exception as e:
            print(f"❌ Test {test_func.__name__} crashed: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed! Backend API is working correctly.")
        return 0
    else:
        failed = tester.tests_run - tester.tests_passed
        print(f"⚠️  {failed} test(s) failed. Please check the issues above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())