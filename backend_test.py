#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Mobile Dietitian App
Tests all endpoints with realistic data and multiple languages
"""

import requests
import json
import time
from datetime import datetime
import uuid

# Backend URL from frontend .env
BACKEND_URL = "https://dietlify.preview.emergentagent.com/api"

class DietitianAppTester:
    def __init__(self):
        self.session = requests.Session()
        self.test_user_id = None
        self.test_session_id = None
        self.results = {
            "passed": 0,
            "failed": 0,
            "errors": []
        }
    
    def log_result(self, test_name, success, message=""):
        if success:
            self.results["passed"] += 1
            print(f"✅ {test_name}: PASSED {message}")
        else:
            self.results["failed"] += 1
            self.results["errors"].append(f"{test_name}: {message}")
            print(f"❌ {test_name}: FAILED - {message}")
    
    def test_user_profile_creation(self):
        """Test user profile creation with different languages"""
        print("\n=== Testing User Profile Creation ===")
        
        # Test Turkish user
        turkish_profile = {
            "weight": 75.5,
            "height": 175.0,
            "age": 28,
            "target_weight": 70.0,
            "language": "tr"
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/users/profile", json=turkish_profile)
            if response.status_code == 200:
                data = response.json()
                self.test_user_id = data["id"]
                
                # Verify water calculation (30ml per kg)
                expected_water = turkish_profile["weight"] * 30
                if data["daily_water_goal"] == expected_water:
                    self.log_result("User Profile Creation (Turkish)", True, f"Water goal: {data['daily_water_goal']}ml")
                else:
                    self.log_result("User Profile Creation (Turkish)", False, f"Water calculation wrong: got {data['daily_water_goal']}, expected {expected_water}")
            else:
                self.log_result("User Profile Creation (Turkish)", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("User Profile Creation (Turkish)", False, str(e))
        
        # Test English user
        english_profile = {
            "weight": 68.0,
            "height": 165.0,
            "age": 25,
            "target_weight": 62.0,
            "language": "en"
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/users/profile", json=english_profile)
            if response.status_code == 200:
                self.log_result("User Profile Creation (English)", True)
            else:
                self.log_result("User Profile Creation (English)", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("User Profile Creation (English)", False, str(e))
        
        # Test German user
        german_profile = {
            "weight": 82.0,
            "height": 180.0,
            "age": 35,
            "target_weight": 78.0,
            "language": "de"
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/users/profile", json=german_profile)
            if response.status_code == 200:
                self.log_result("User Profile Creation (German)", True)
            else:
                self.log_result("User Profile Creation (German)", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("User Profile Creation (German)", False, str(e))
    
    def test_user_profile_retrieval(self):
        """Test getting user profile"""
        print("\n=== Testing User Profile Retrieval ===")
        
        if not self.test_user_id:
            self.log_result("User Profile Retrieval", False, "No test user ID available")
            return
        
        try:
            response = self.session.get(f"{BACKEND_URL}/users/profile/{self.test_user_id}")
            if response.status_code == 200:
                data = response.json()
                if data["id"] == self.test_user_id and "daily_water_goal" in data:
                    self.log_result("User Profile Retrieval", True, f"Retrieved user: {data['language']}")
                else:
                    self.log_result("User Profile Retrieval", False, "Missing required fields")
            else:
                self.log_result("User Profile Retrieval", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("User Profile Retrieval", False, str(e))
    
    def test_meal_plans(self):
        """Test meal plan endpoints"""
        print("\n=== Testing Meal Plans ===")
        
        # Test getting all meal plans
        try:
            response = self.session.get(f"{BACKEND_URL}/meal-plans")
            if response.status_code == 200:
                data = response.json()
                if len(data) > 0:
                    # Check if we have 7 days of meals
                    days = set([meal["day"] for meal in data])
                    if len(days) == 7 and all(day in range(1, 8) for day in days):
                        # Check for YouTube search queries
                        has_youtube = all("youtube_search_query" in meal and meal["youtube_search_query"] for meal in data)
                        if has_youtube:
                            self.log_result("Meal Plans - All", True, f"Found {len(data)} meals for 7 days with YouTube queries")
                        else:
                            self.log_result("Meal Plans - All", False, "Missing YouTube search queries")
                    else:
                        self.log_result("Meal Plans - All", False, f"Expected 7 days, got days: {sorted(days)}")
                else:
                    self.log_result("Meal Plans - All", False, "No meal plans found")
            else:
                self.log_result("Meal Plans - All", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("Meal Plans - All", False, str(e))
        
        # Test getting meals by specific days
        for day in [1, 3, 7]:
            try:
                response = self.session.get(f"{BACKEND_URL}/meal-plans/day/{day}")
                if response.status_code == 200:
                    data = response.json()
                    if len(data) > 0 and all(meal["day"] == day for meal in data):
                        # Check for unique content
                        meal_names = [meal["name"]["tr"] for meal in data if "name" in meal and "tr" in meal["name"]]
                        if len(meal_names) == len(set(meal_names)):
                            self.log_result(f"Meal Plans - Day {day}", True, f"Found {len(data)} unique meals")
                        else:
                            self.log_result(f"Meal Plans - Day {day}", False, "Duplicate meal names found")
                    else:
                        self.log_result(f"Meal Plans - Day {day}", False, f"No meals or wrong day filter")
                else:
                    self.log_result(f"Meal Plans - Day {day}", False, f"Status: {response.status_code}")
            except Exception as e:
                self.log_result(f"Meal Plans - Day {day}", False, str(e))
    
    def test_exercises(self):
        """Test exercise endpoints"""
        print("\n=== Testing Exercises ===")
        
        # Test getting all exercises
        try:
            response = self.session.get(f"{BACKEND_URL}/exercises")
            if response.status_code == 200:
                data = response.json()
                if len(data) > 0:
                    # Check for YouTube search queries
                    has_youtube = all("youtube_search_query" in ex and ex["youtube_search_query"] for ex in data)
                    categories = set([ex["category"] for ex in data])
                    if has_youtube:
                        self.log_result("Exercises - All", True, f"Found {len(data)} exercises in categories: {categories}")
                    else:
                        self.log_result("Exercises - All", False, "Missing YouTube search queries")
                else:
                    self.log_result("Exercises - All", False, "No exercises found")
            else:
                self.log_result("Exercises - All", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("Exercises - All", False, str(e))
        
        # Test filtering by category
        categories_to_test = ["cardio", "strength", "flexibility", "hiit"]
        for category in categories_to_test:
            try:
                response = self.session.get(f"{BACKEND_URL}/exercises?category={category}")
                if response.status_code == 200:
                    data = response.json()
                    if len(data) > 0 and all(ex["category"] == category for ex in data):
                        self.log_result(f"Exercises - {category.title()}", True, f"Found {len(data)} exercises")
                    else:
                        self.log_result(f"Exercises - {category.title()}", False, f"No exercises or wrong category filter")
                else:
                    self.log_result(f"Exercises - {category.title()}", False, f"Status: {response.status_code}")
            except Exception as e:
                self.log_result(f"Exercises - {category.title()}", False, str(e))
    
    def test_fasting(self):
        """Test fasting functionality"""
        print("\n=== Testing Fasting ===")
        
        if not self.test_user_id:
            self.log_result("Fasting Tests", False, "No test user ID available")
            return
        
        # Test starting fasting session
        try:
            fasting_data = {"user_id": self.test_user_id}
            response = self.session.post(f"{BACKEND_URL}/fasting/start", json=fasting_data)
            if response.status_code == 200:
                data = response.json()
                self.test_session_id = data["id"]
                if data["status"] == "active" and data["user_id"] == self.test_user_id:
                    self.log_result("Fasting - Start Session", True, f"Session ID: {data['id']}")
                else:
                    self.log_result("Fasting - Start Session", False, "Invalid session data")
            else:
                self.log_result("Fasting - Start Session", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("Fasting - Start Session", False, str(e))
        
        # Test getting fasting status
        try:
            response = self.session.get(f"{BACKEND_URL}/fasting/status/{self.test_user_id}")
            if response.status_code == 200:
                data = response.json()
                if data["active"] and "elapsed_hours" in data and "fat_burning_started" in data:
                    self.log_result("Fasting - Get Status", True, f"Elapsed: {data['elapsed_hours']:.2f}h, Fat burning: {data['fat_burning_started']}")
                else:
                    self.log_result("Fasting - Get Status", False, "Missing status fields")
            else:
                self.log_result("Fasting - Get Status", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("Fasting - Get Status", False, str(e))
        
        # Test duplicate session prevention
        try:
            fasting_data = {"user_id": self.test_user_id}
            response = self.session.post(f"{BACKEND_URL}/fasting/start", json=fasting_data)
            if response.status_code == 400:
                self.log_result("Fasting - Duplicate Prevention", True, "Correctly prevented duplicate session")
            else:
                self.log_result("Fasting - Duplicate Prevention", False, f"Should have returned 400, got {response.status_code}")
        except Exception as e:
            self.log_result("Fasting - Duplicate Prevention", False, str(e))
    
    def test_water_tracking(self):
        """Test water tracking functionality"""
        print("\n=== Testing Water Tracking ===")
        
        if not self.test_user_id:
            self.log_result("Water Tracking Tests", False, "No test user ID available")
            return
        
        # Test logging water intake
        water_logs = [
            {"user_id": self.test_user_id, "amount_ml": 250},  # Default glass
            {"user_id": self.test_user_id, "amount_ml": 500},  # Large glass
            {"user_id": self.test_user_id, "amount_ml": 300},  # Custom amount
        ]
        
        for i, water_data in enumerate(water_logs):
            try:
                response = self.session.post(f"{BACKEND_URL}/water/log", json=water_data)
                if response.status_code == 200:
                    data = response.json()
                    if data["user_id"] == self.test_user_id and data["amount_ml"] == water_data["amount_ml"]:
                        self.log_result(f"Water - Log Entry {i+1}", True, f"Logged {data['amount_ml']}ml")
                    else:
                        self.log_result(f"Water - Log Entry {i+1}", False, "Invalid log data")
                else:
                    self.log_result(f"Water - Log Entry {i+1}", False, f"Status: {response.status_code}")
            except Exception as e:
                self.log_result(f"Water - Log Entry {i+1}", False, str(e))
        
        # Test getting today's water intake
        try:
            response = self.session.get(f"{BACKEND_URL}/water/today/{self.test_user_id}")
            if response.status_code == 200:
                data = response.json()
                expected_total = sum([log["amount_ml"] for log in water_logs])
                if ("total_ml" in data and "goal_ml" in data and "percentage" in data and "glasses" in data):
                    if data["total_ml"] == expected_total and data["glasses"] == len(water_logs):
                        self.log_result("Water - Today's Intake", True, f"Total: {data['total_ml']}ml, Goal: {data['goal_ml']}ml, {data['percentage']:.1f}%")
                    else:
                        self.log_result("Water - Today's Intake", False, f"Expected {expected_total}ml and {len(water_logs)} glasses, got {data['total_ml']}ml and {data['glasses']} glasses")
                else:
                    self.log_result("Water - Today's Intake", False, "Missing required fields")
            else:
                self.log_result("Water - Today's Intake", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("Water - Today's Intake", False, str(e))
    
    def test_motivation_images(self):
        """Test motivation images endpoint"""
        print("\n=== Testing Motivation Images ===")
        
        try:
            response = self.session.get(f"{BACKEND_URL}/motivation/images")
            if response.status_code == 200:
                data = response.json()
                if len(data) > 0:
                    # Check if all images have required fields
                    valid_images = all("image_url" in img and "category" in img for img in data)
                    if valid_images:
                        self.log_result("Motivation Images", True, f"Found {len(data)} motivation images")
                    else:
                        self.log_result("Motivation Images", False, "Some images missing required fields")
                else:
                    self.log_result("Motivation Images", False, "No motivation images found")
            else:
                self.log_result("Motivation Images", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("Motivation Images", False, str(e))
    
    def test_subscription_status(self):
        """Test subscription status (mock)"""
        print("\n=== Testing Subscription Status ===")
        
        if not self.test_user_id:
            self.log_result("Subscription Status", False, "No test user ID available")
            return
        
        try:
            response = self.session.get(f"{BACKEND_URL}/subscription/status/{self.test_user_id}")
            if response.status_code == 200:
                data = response.json()
                required_fields = ["active", "plan", "price", "next_billing_date", "features"]
                if all(field in data for field in required_fields):
                    if data["active"] and isinstance(data["features"], list) and len(data["features"]) > 0:
                        self.log_result("Subscription Status", True, f"Plan: {data['plan']}, Price: {data['price']}, Features: {len(data['features'])}")
                    else:
                        self.log_result("Subscription Status", False, "Invalid subscription data")
                else:
                    self.log_result("Subscription Status", False, f"Missing fields: {[f for f in required_fields if f not in data]}")
            else:
                self.log_result("Subscription Status", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("Subscription Status", False, str(e))
    
    def test_language_support(self):
        """Test multi-language support in meal plans and exercises"""
        print("\n=== Testing Language Support ===")
        
        languages = ["tr", "en", "de"]
        
        # Test meal plans language support
        try:
            response = self.session.get(f"{BACKEND_URL}/meal-plans")
            if response.status_code == 200:
                data = response.json()
                if len(data) > 0:
                    # Check if all meals have all language versions
                    sample_meal = data[0]
                    if all(lang in sample_meal.get("name", {}) for lang in languages):
                        self.log_result("Language Support - Meal Plans", True, f"All languages supported: {languages}")
                    else:
                        missing_langs = [lang for lang in languages if lang not in sample_meal.get("name", {})]
                        self.log_result("Language Support - Meal Plans", False, f"Missing languages: {missing_langs}")
                else:
                    self.log_result("Language Support - Meal Plans", False, "No meal plans to check")
            else:
                self.log_result("Language Support - Meal Plans", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("Language Support - Meal Plans", False, str(e))
        
        # Test exercises language support
        try:
            response = self.session.get(f"{BACKEND_URL}/exercises")
            if response.status_code == 200:
                data = response.json()
                if len(data) > 0:
                    # Check if all exercises have all language versions
                    sample_exercise = data[0]
                    if all(lang in sample_exercise.get("name", {}) for lang in languages):
                        self.log_result("Language Support - Exercises", True, f"All languages supported: {languages}")
                    else:
                        missing_langs = [lang for lang in languages if lang not in sample_exercise.get("name", {})]
                        self.log_result("Language Support - Exercises", False, f"Missing languages: {missing_langs}")
                else:
                    self.log_result("Language Support - Exercises", False, "No exercises to check")
            else:
                self.log_result("Language Support - Exercises", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("Language Support - Exercises", False, str(e))
    
    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting Dietitian App Backend API Tests")
        print(f"Backend URL: {BACKEND_URL}")
        print("=" * 60)
        
        # Run all test methods
        self.test_user_profile_creation()
        self.test_user_profile_retrieval()
        self.test_meal_plans()
        self.test_exercises()
        self.test_fasting()
        self.test_water_tracking()
        self.test_motivation_images()
        self.test_subscription_status()
        self.test_language_support()
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {self.results['passed']}")
        print(f"❌ Failed: {self.results['failed']}")
        print(f"📈 Success Rate: {(self.results['passed'] / (self.results['passed'] + self.results['failed']) * 100):.1f}%")
        
        if self.results["errors"]:
            print("\n🔍 FAILED TESTS:")
            for error in self.results["errors"]:
                print(f"   • {error}")
        
        return self.results

if __name__ == "__main__":
    tester = DietitianAppTester()
    results = tester.run_all_tests()