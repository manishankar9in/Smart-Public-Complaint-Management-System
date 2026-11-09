"""
Authoritative datasets and seed functions for:
1. Complete India States & Union Territories with official districts.
2. Complete Departments & Complaint Types catalog (with 'Other' in every department).
Idempotent and safe to run multiple times without duplicating data.
"""

from datetime import datetime
import logging

logger = logging.getLogger("data_seed")

INDIA_LOCATIONS = {
    "Andhra Pradesh": [
        "Alluri Sitharama Raju", "Anakapalli", "Ananthapur", "Annamayya", "Bapatla",
        "Chittoor", "Dr. B.R. Ambedkar Konaseema", "East Godavari", "Eluru", "Guntur",
        "Kakinada", "Krishna", "Kurnool", "Nandyal", "NTR", "Palnadu",
        "Parvathipuram Manyam", "Prakasam", "Sri Potti Sriramulu Nellore", "Sri Sathya Sai",
        "Srikakulam", "Tirupati", "Visakhapatnam", "Vizianagaram", "West Godavari", "YSR Kadapa"
    ],
    "Arunachal Pradesh": [
        "Anjaw", "Changlang", "Dibang Valley", "East Kameng", "East Siang",
        "Kamle", "Kra Daadi", "Kurung Kumey", "Lepa Rada", "Lohit",
        "Longding", "Lower Dibang Valley", "Lower Siang", "Lower Subansiri", "Namsai",
        "Pakke Kessang", "Papum Pare", "Shi Yomi", "Siang", "Tawang",
        "Tirap", "Upper Siang", "Upper Subansiri", "West Kameng", "West Siang"
    ],
    "Assam": [
        "Bajali", "Baksa", "Barpeta", "Biswanath", "Bongaigaon",
        "Cachar", "Charaideo", "Chirang", "Darrang", "Dhemaji",
        "Dhubri", "Dibrugarh", "Dima Hasao", "Goalpara", "Golaghat",
        "Hailakandi", "Hojai", "Jorhat", "Kamrup", "Kamrup Metropolitan",
        "Karbi Anglong", "Karimganj", "Kokrajhar", "Lakhimpur", "Majuli",
        "Morigaon", "Nagaon", "Nalbari", "Sivasagar", "Sonitpur",
        "South Salmara-Mankachar", "Tamulpur", "Tinsukia", "Udalguri", "West Karbi Anglong"
    ],
    "Bihar": [
        "Araria", "Arwal", "Aurangabad", "Banka", "Begusarai",
        "Bhagalpur", "Bhojpur", "Buxar", "Darbhanga", "East Champaran",
        "Gaya", "Gopalganj", "Jamui", "Jehanabad", "Kaimur",
        "Katihar", "Khagaria", "Kishanganj", "Lakhisarai", "Madhepura",
        "Madhubani", "Munger", "Muzaffarpur", "Nalanda", "Nawada",
        "Patna", "Purnia", "Rohtas", "Saharsa", "Samastipur",
        "Saran", "Sheikhpura", "Sheohar", "Sitamarhi", "Siwan",
        "Supaul", "Vaishali", "West Champaran"
    ],
    "Chhattisgarh": [
        "Balod", "Baloda Bazar-Bhatapara", "Balrampur-Ramanujganj", "Bastar", "Bemetara",
        "Bijapur", "Bilaspur", "Dantewada", "Dhamtari", "Durg",
        "Gariaband", "Gaurela-Pendra-Marwahi", "Janjgir-Champa", "Jashpur", "Kabirdham",
        "Kanker", "Khairagarh-Chhuikhadan-Gandai", "Kondagaon", "Korba", "Koriya",
        "Mahasamund", "Manendragarh-Chirmiri-Bharatpur", "Mohla-Manpur-Ambagarh Chowki",
        "Mungeli", "Narayanpur", "Raigarh", "Raipur", "Rajnandgaon",
        "Sakti", "Sarangarh-Bilaigarh", "Sukma", "Surajpur", "Surguja"
    ],
    "Goa": [
        "North Goa", "South Goa"
    ],
    "Gujarat": [
        "Ahmedabad", "Amreli", "Anand", "Aravalli", "Banaskantha",
        "Bharuch", "Bhavnagar", "Botad", "Chhota Udaipur", "Dahod",
        "Dang", "Devbhumi Dwarka", "Gandhinagar", "Gir Somnath", "Jamnagar",
        "Junagadh", "Kheda", "Kutch", "Mahisagar", "Mehsana",
        "Morbi", "Narmada", "Navsari", "Panchmahal", "Patan",
        "Porbandar", "Rajkot", "Sabarkantha", "Surat", "Surendranagar",
        "Tapi", "Vadodara", "Valsad"
    ],
    "Haryana": [
        "Ambala", "Bhiwani", "Charkhi Dadri", "Faridabad", "Fatehabad",
        "Gurugram", "Hisar", "Jhajjar", "Jind", "Kaithal",
        "Karnal", "Kurukshetra", "Mahendragarh", "Nuh", "Palwal",
        "Panchkula", "Panipat", "Rewari", "Rohtak", "Sirsa",
        "Sonipat", "Yamunanagar"
    ],
    "Himachal Pradesh": [
        "Bilaspur", "Chamba", "Hamirpur", "Kangra", "Kinnaush", "Kinnaur",
        "Kullu", "Lahaul and Spiti", "Mandi", "Shimla", "Sirmaur",
        "Solan", "Una"
    ],
    "Jharkhand": [
        "Bokaro", "Chatra", "Deoghar", "Dhanbad", "Dumka",
        "East Singhbhum", "Garhwa", "Giridih", "Godda", "Gumla",
        "Hazaribagh", "Jamtara", "Khunti", "Koderma", "Latehar",
        "Lohardaga", "Pakur", "Palamu", "Ramgarh", "Ranchi",
        "Sahebganj", "Seraikela Kharsawan", "Simdega", "West Singhbhum"
    ],
    "Karnataka": [
        "Bagalkot", "Ballari", "Belagavi", "Bengaluru Rural", "Bengaluru Urban",
        "Bidar", "Chamarajanagar", "Chikkaballapur", "Chikkamagaluru", "Chitradurga",
        "Dakshina Kannada", "Davanagere", "Dharwad", "Gadag", "Hassan",
        "Haveri", "Kalaburagi", "Kodagu", "Kolar", "Koppal",
        "Mandya", "Mysuru", "Raichur", "Ramanagara", "Shivamogga",
        "Tumakuru", "Udupi", "Uttara Kannada", "Vijayanagara", "Vijayapura", "Yadgir"
    ],
    "Kerala": [
        "Alappuzha", "Ernakulam", "Idukki", "Kannur", "Kasaragod",
        "Kollam", "Kottayam", "Kozhikode", "Malappuram", "Palakkad",
        "Pathanamthitta", "Thiruvananthapuram", "Thrissur", "Wayanad"
    ],
    "Madhya Pradesh": [
        "Agar Malwa", "Alirajpur", "Anuppur", "Ashoknagar", "Balaghat",
        "Barwani", "Betul", "Bhind", "Bhopal", "Burhanpur",
        "Chhatarpur", "Chhindwara", "Damoh", "Datia", "Dewas",
        "Dhar", "Dindori", "Guna", "Gwalior", "Harda",
        "Hoshangabad", "Indore", "Jabalpur", "Jhabua", "Katni",
        "Khandwa", "Khargone", "Maihar", "Mandla", "Mandsaur",
        "Mauganj", "Morena", "Narsinghpur", "Neemuch", "Niwari",
        "Pandhurna", "Panna", "Raisen", "Rajgarh", "Ratlam",
        "Rewa", "Sagar", "Satna", "Sehore", "Seoni",
        "Shahdol", "Shajapur", "Sheopur", "Shivpuri", "Sidhi",
        "Singrauli", "Tikamgarh", "Ujjain", "Umaria", "Vidisha"
    ],
    "Maharashtra": [
        "Ahmednagar", "Akola", "Amravati", "Chhatrapati Sambhajinagar", "Beed",
        "Bhandara", "Buldhana", "Chandrapur", "Dhule", "Gadchiroli",
        "Gondia", "Hingoli", "Jalgaon", "Jalna", "Kolhapur",
        "Latur", "Mumbai City", "Mumbai Suburban", "Nagpur", "Nanded",
        "Nandurbar", "Nashik", "Dharashiv", "Palghar", "Parbhani",
        "Pune", "Raigad", "Ratnagiri", "Sangli", "Satara",
        "Sindhudurg", "Solapur", "Thane", "Wardha", "Washim", "Yavatmal"
    ],
    "Manipur": [
        "Bishnupur", "Chandel", "Churachandpur", "Imphal East", "Imphal West",
        "Jiribam", "Kakching", "Kamjong", "Kangpokpi", "Noney",
        "Pherzawl", "Senapati", "Tamenglong", "Tengnoupal", "Thoubal", "Ukhrul"
    ],
    "Meghalaya": [
        "East Garo Hills", "East Jaintia Hills", "East Khasi Hills", "Eastern West Khasi Hills",
        "North Garo Hills", "Ri Bhoi", "South Garo Hills", "South West Garo Hills",
        "South West Khasi Hills", "West Garo Hills", "West Jaintia Hills", "West Khasi Hills"
    ],
    "Mizoram": [
        "Aizawl", "Champhai", "Hnahthial", "Khawzawl", "Kolasib",
        "Lawngtlai", "Lunglei", "Mamit", "Saitual", "Serchhip", "Siaha"
    ],
    "Nagaland": [
        "Chumoukedima", "Dimapur", "Kiphire", "Kohima", "Longleng",
        "Mokokchung", "Mon", "Niuland", "Noklak", "Peren",
        "Phek", "Shamator", "Tseminyu", "Tuensang", "Wokha", "Zunheboto"
    ],
    "Odisha": [
        "Angul", "Balangir", "Balasore", "Bargarh", "Bhadrak",
        "Boudh", "Cuttack", "Deogarh", "Dhenkanal", "Gajapati",
        "Ganjam", "Jagatsinghpur", "Jajpur", "Jharsuguda", "Kalahandi",
        "Kandhamal", "Kendrapara", "Kendujhar", "Khordha", "Koraput",
        "Malkangiri", "Mayurbhanj", "Nabarangpur", "Nayagarh", "Nuapada",
        "Puri", "Rayagada", "Sambalpur", "Subarnapur", "Sundargarh"
    ],
    "Punjab": [
        "Amritsar", "Barnala", "Bathinda", "Faridkot", "Fatehgarh Sahib",
        "Fazilka", "Ferozepur", "Gurdaspur", "Hoshiarpur", "Jalandhar",
        "Kapurthala", "Ludhiana", "Malerkotla", "Mansa", "Moga",
        "Mohali", "Muktsar", "Pathankot", "Patiala", "Rupnagar",
        "Sangrur", "Shaheed Bhagat Singh Nagar", "Tarn Taran"
    ],
    "Rajasthan": [
        "Ajmer", "Alwar", "Anupgarh", "Balotra", "Banswara",
        "Baran", "Barmer", "Beawar", "Bharatpur", "Bhilwara",
        "Bikaner", "Bundi", "Chittorgarh", "Churu", "Dausa",
        "Deeg", "Didwana-Kuchaman", "Dholpur", "Dudu", "Dungarpur",
        "Ganganagar", "Gangapur City", "Hanumangarh", "Jaipur", "Jaipur Rural",
        "Jaisalmer", "Jalore", "Jhalawar", "Jhunjhunu", "Jodhpur",
        "Jodhpur Rural", "Karauli", "Kekri", "Khairthal-Tijara", "Kota",
        "Kotputli-Behror", "Nagaur", "Neem Ka Thana", "Pali", "Phalodi",
        "Pratapgarh", "Rajsamand", "Salumbar", "Sanchore", "Sawai Madhopur",
        "Shahpura", "Sikar", "Sirohi", "Tonk", "Udaipur"
    ],
    "Sikkim": [
        "Gangtok", "Gyalshing", "Mangan", "Namchi", "Pakyong", "Soreng"
    ],
    "Tamil Nadu": [
        "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore",
        "Dharmapuri", "Dindigul", "Erode", "Kallakurichi", "Kanchipuram",
        "Kanyakumari", "Karur", "Krishnagiri", "Madurai", "Mayiladuthurai",
        "Nagapattinam", "Namakkal", "Nilgiris", "Perambalur", "Pudukkottai",
        "Ramanathapuram", "Ranipet", "Salem", "Sivaganga", "Tenkasi",
        "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
        "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur",
        "Vellore", "Viluppuram", "Virudhunagar"
    ],
    "Telangana": [
        "Adilabad", "Bhadradri Kothagudem", "Hanamkonda", "Hyderabad", "Jagtial",
        "Jangaon", "Jayashankar Bhupalpally", "Jogulamba Gadwal", "Kamareddy", "Karimnagar",
        "Khammam", "Kumuram Bheem Asifabad", "Mahabubabad", "Mahabubnagar", "Mancherial",
        "Medak", "Medchal-Malkajgiri", "Mulugu", "Nagarkurnool", "Nalgonda",
        "Narayanpet", "Nirmal", "Nizamabad", "Peddapalli", "Rajanna Sircilla",
        "Ranga Reddy", "Sangareddy", "Siddipet", "Suryapet", "Vikarabad",
        "Wanaparthy", "Warangal", "Yadadri Bhuvanagiri"
    ],
    "Tripura": [
        "Dhalai", "Gomati", "Khowai", "North Tripura", "Sepahijala",
        "South Tripura", "Unakoti", "West Tripura"
    ],
    "Uttar Pradesh": [
        "Agra", "Aligarh", "Ambedkar Nagar", "Amethi", "Amroha",
        "Auraiya", "Ayodhya", "Azamgarh", "Baghpat", "Bahraich",
        "Ballia", "Balrampur", "Banda", "Barabanki", "Bareilly",
        "Basti", "Bhadohi", "Bijnor", "Budaun", "Bulandshahr",
        "Chandauli", "Chitrakoot", "Deoria", "Etah", "Etawah",
        "Farrukhabad", "Fatehpur", "Firozabad", "Gautam Buddha Nagar", "Ghaziabad",
        "Ghazipur", "Gonda", "Gorakhpur", "Hamirpur", "Hapur",
        "Hardoi", "Hathras", "Jalaun", "Jaunpur", "Jhansi",
        "Kannauj", "Kanpur Dehat", "Kanpur Nagar", "Kasganj", "Kaushambi",
        "Kheri", "Kushinagar", "Lalitpur", "Lucknow", "Maharajganj",
        "Mahoba", "Mainpuri", "Mathura", "Mau", "Meerut",
        "Mirzapur", "Moradabad", "Muzaffarnagar", "Pilibhit", "Pratapgarh",
        "Prayagraj", "Raebareli", "Rampur", "Saharanpur", "Sambhal",
        "Sant Kabir Nagar", "Shahjahanpur", "Shamli", "Shravasti", "Siddharthnagar",
        "Sitapur", "Sonbhadra", "Sultanpur", "Unnao", "Varanasi"
    ],
    "Uttarakhand": [
        "Almora", "Bageshwar", "Chamoli", "Champawat", "Dehradun",
        "Haridwar", "Nainital", "Pauri Garhwal", "Pithoragarh", "Rudraprayag",
        "Tehri Garhwal", "Udham Singh Nagar", "Uttarkashi"
    ],
    "West Bengal": [
        "Alipurduar", "Bankura", "Birbhum", "Cooch Behar", "Dakshin Dinajpur",
        "Darjeeling", "Hooghly", "Howrah", "Jalpaiguri", "Jhargram",
        "Kalimpong", "Kolkata", "Malda", "Murshidabad", "Nadia",
        "North 24 Parganas", "Paschim Bardhaman", "Paschim Medinipur", "Purba Bardhaman", "Purba Medinipur",
        "Purulia", "South 24 Parganas", "Uttar Dinajpur"
    ],
    # Union Territories (8)
    "Andaman and Nicobar Islands": ["Nicobar", "North and Middle Andaman", "South Andaman"],
    "Chandigarh": ["Chandigarh"],
    "Dadra and Nagar Haveli and Daman and Diu": ["Dadra and Nagar Haveli", "Daman", "Diu"],
    "Delhi": [
        "Central Delhi", "East Delhi", "New Delhi", "North Delhi", "North East Delhi",
        "North West Delhi", "Shahdara", "South Delhi", "South East Delhi", "South West Delhi", "West Delhi"
    ],
    "Jammu and Kashmir": [
        "Anantnag", "Bandipora", "Baramulla", "Budgam", "Doda",
        "Ganderbal", "Jammu", "Kathua", "Kishtwar", "Kulgam",
        "Kupwara", "Poonch", "Pulwama", "Rajouri", "Ramban",
        "Reasi", "Samba", "Shopian", "Srinagar", "Udhampur"
    ],
    "Ladakh": ["Kargil", "Leh"],
    "Lakshadweep": ["Lakshadweep"],
    "Puducherry": ["Karaikal", "Mahe", "Puducherry", "Yanam"]
}


# Comprehensive Departments Catalog (35 Departments) with full complaint types & mandatory "Other"
DEPARTMENTS_CATALOG = [
    {
        "code": "ELECTRICITY",
        "name": "Electricity & Power",
        "category_alias": "Electricity Issue",
        "operational_dept": "Electricity",
        "duty": "Electricity",
        "complaint_types": [
            {"name": "Power outage", "code": "POWER_OUTAGE", "priority": "High"},
            {"name": "Frequent power cuts", "code": "FREQUENT_POWER_CUTS", "priority": "Medium"},
            {"name": "Low voltage", "code": "LOW_VOLTAGE", "priority": "Medium"},
            {"name": "High voltage", "code": "HIGH_VOLTAGE", "priority": "High"},
            {"name": "Transformer failure", "code": "TRANSFORMER_FAILURE", "priority": "High"},
            {"name": "Transformer damage", "code": "TRANSFORMER_DAMAGE", "priority": "High"},
            {"name": "Electricity pole damaged", "code": "ELECTRICITY_POLE_DAMAGED", "priority": "Medium"},
            {"name": "Fallen electric pole", "code": "FALLEN_ELECTRIC_POLE", "priority": "Critical"},
            {"name": "Broken electric wire", "code": "BROKEN_ELECTRIC_WIRE", "priority": "Critical"},
            {"name": "Exposed/live wire", "code": "EXPOSED_LIVE_WIRE", "priority": "Critical"},
            {"name": "Streetlight not working", "code": "STREETLIGHT_NOT_WORKING", "priority": "Low"},
            {"name": "Streetlight damaged", "code": "STREETLIGHT_DAMAGED", "priority": "Low"},
            {"name": "New electricity connection", "code": "NEW_ELECTRICITY_CONNECTION", "priority": "Low"},
            {"name": "Electricity connection delay", "code": "ELECTRICITY_CONNECTION_DELAY", "priority": "Low"},
            {"name": "Meter not working", "code": "METER_NOT_WORKING", "priority": "Medium"},
            {"name": "Meter damaged", "code": "METER_DAMAGED", "priority": "Medium"},
            {"name": "Wrong electricity bill", "code": "WRONG_ELECTRICITY_BILL", "priority": "Low"},
            {"name": "Excessive electricity bill", "code": "EXCESSIVE_ELECTRICITY_BILL", "priority": "Low"},
            {"name": "Power theft", "code": "POWER_THEFT", "priority": "Medium"},
            {"name": "Illegal electricity connection", "code": "ILLEGAL_ELECTRICITY_CONNECTION", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "WATER_SUPPLY",
        "name": "Water Supply",
        "category_alias": "Water Supply Problem",
        "operational_dept": "Water Board",
        "duty": "Water",
        "complaint_types": [
            {"name": "No water supply", "code": "NO_WATER_SUPPLY", "priority": "High"},
            {"name": "Irregular water supply", "code": "IRREGULAR_WATER_SUPPLY", "priority": "Medium"},
            {"name": "Low water pressure", "code": "LOW_WATER_PRESSURE", "priority": "Medium"},
            {"name": "Water leakage", "code": "WATER_LEAKAGE", "priority": "Medium"},
            {"name": "Pipeline damaged", "code": "PIPELINE_DAMAGED", "priority": "High"},
            {"name": "Pipeline burst", "code": "PIPELINE_BURST", "priority": "High"},
            {"name": "Contaminated water", "code": "CONTAMINATED_WATER", "priority": "Critical"},
            {"name": "Dirty water", "code": "DIRTY_WATER", "priority": "High"},
            {"name": "Bad smell/taste", "code": "BAD_SMELL_TASTE", "priority": "High"},
            {"name": "Drinking water shortage", "code": "DRINKING_WATER_SHORTAGE", "priority": "High"},
            {"name": "Public tap damaged", "code": "PUBLIC_TAP_DAMAGED", "priority": "Low"},
            {"name": "Hand pump not working", "code": "HAND_PUMP_NOT_WORKING", "priority": "Medium"},
            {"name": "Borewell problem", "code": "BOREWELL_PROBLEM", "priority": "Medium"},
            {"name": "Water tanker not supplied", "code": "WATER_TANKER_NOT_SUPPLIED", "priority": "High"},
            {"name": "Water tanker delay", "code": "WATER_TANKER_DELAY", "priority": "Medium"},
            {"name": "Illegal water connection", "code": "ILLEGAL_WATER_CONNECTION", "priority": "Medium"},
            {"name": "Water meter problem", "code": "WATER_METER_PROBLEM", "priority": "Low"},
            {"name": "Water bill issue", "code": "WATER_BILL_ISSUE", "priority": "Low"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "ROADS_INFRASTRUCTURE",
        "name": "Roads & Infrastructure",
        "category_alias": "Road Damage / Potholes",
        "operational_dept": "Public Works",
        "duty": "Road",
        "complaint_types": [
            {"name": "Pothole", "code": "POTHOLE", "priority": "Medium"},
            {"name": "Damaged road", "code": "DAMAGED_ROAD", "priority": "Medium"},
            {"name": "Broken road", "code": "BROKEN_ROAD", "priority": "Medium"},
            {"name": "Road cracks", "code": "ROAD_CRACKS", "priority": "Low"},
            {"name": "Road sinking", "code": "ROAD_SINKING", "priority": "Critical"},
            {"name": "Unfinished road", "code": "UNFINISHED_ROAD", "priority": "Low"},
            {"name": "Poor road construction", "code": "POOR_ROAD_CONSTRUCTION", "priority": "Low"},
            {"name": "Road repair required", "code": "ROAD_REPAIR_REQUIRED", "priority": "Medium"},
            {"name": "Footpath damaged", "code": "FOOTPATH_DAMAGED", "priority": "Low"},
            {"name": "Footpath blocked", "code": "FOOTPATH_BLOCKED", "priority": "Low"},
            {"name": "Missing traffic sign", "code": "MISSING_TRAFFIC_SIGN", "priority": "Low"},
            {"name": "Damaged traffic sign", "code": "DAMAGED_TRAFFIC_SIGN", "priority": "Low"},
            {"name": "Missing road markings", "code": "MISSING_ROAD_MARKINGS", "priority": "Low"},
            {"name": "Speed breaker damaged", "code": "SPEED_BREAKER_DAMAGED", "priority": "Low"},
            {"name": "Bridge damage", "code": "BRIDGE_DAMAGE", "priority": "Critical"},
            {"name": "Flyover issue", "code": "FLYOVER_ISSUE", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "DRAINAGE_SEWERAGE",
        "name": "Drainage & Sewerage",
        "category_alias": "Drainage / Cleaning",
        "operational_dept": "Water Board",
        "duty": "Water",
        "complaint_types": [
            {"name": "Drain blocked", "code": "DRAIN_BLOCKED", "priority": "Medium"},
            {"name": "Drain overflowing", "code": "DRAIN_OVERFLOWING", "priority": "High"},
            {"name": "Sewer blockage", "code": "SEWER_BLOCKAGE", "priority": "Medium"},
            {"name": "Sewer overflow", "code": "SEWER_OVERFLOW", "priority": "High"},
            {"name": "Open drain", "code": "OPEN_DRAIN", "priority": "Medium"},
            {"name": "Broken drain", "code": "BROKEN_DRAIN", "priority": "Medium"},
            {"name": "Manhole open", "code": "MANHOLE_OPEN", "priority": "Critical"},
            {"name": "Manhole cover missing", "code": "MANHOLE_COVER_MISSING", "priority": "Critical"},
            {"name": "Manhole damaged", "code": "MANHOLE_DAMAGED", "priority": "High"},
            {"name": "Sewage leakage", "code": "SEWAGE_LEAKAGE", "priority": "High"},
            {"name": "Bad sewage smell", "code": "BAD_SEWAGE_SMELL", "priority": "Medium"},
            {"name": "Waterlogging", "code": "WATERLOGGING", "priority": "High"},
            {"name": "Rainwater drainage problem", "code": "RAINWATER_DRAINAGE_PROBLEM", "priority": "High"},
            {"name": "Storm-water drain blockage", "code": "STORM_WATER_DRAIN_BLOCKAGE", "priority": "High"},
            {"name": "Flooded street", "code": "FLOODED_STREET", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "GARBAGE_WASTE",
        "name": "Garbage & Waste Management",
        "category_alias": "Garbage / Sanitation",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Garbage not collected", "code": "GARBAGE_NOT_COLLECTED", "priority": "Medium"},
            {"name": "Irregular garbage collection", "code": "IRREGULAR_GARBAGE_COLLECTION", "priority": "Medium"},
            {"name": "Garbage dumped on road", "code": "GARBAGE_DUMPED_ON_ROAD", "priority": "Medium"},
            {"name": "Garbage dumped in public place", "code": "GARBAGE_DUMPED_IN_PUBLIC_PLACE", "priority": "Medium"},
            {"name": "Overflowing garbage bin", "code": "OVERFLOWING_GARBAGE_BIN", "priority": "Medium"},
            {"name": "Garbage bin damaged", "code": "GARBAGE_BIN_DAMAGED", "priority": "Low"},
            {"name": "Garbage bin missing", "code": "GARBAGE_BIN_MISSING", "priority": "Low"},
            {"name": "Door-to-door collection problem", "code": "DOOR_TO_DOOR_COLLECTION_PROBLEM", "priority": "Low"},
            {"name": "Waste segregation problem", "code": "WASTE_SEGREGATION_PROBLEM", "priority": "Low"},
            {"name": "Construction waste", "code": "CONSTRUCTION_WASTE", "priority": "Low"},
            {"name": "Dead animal removal", "code": "DEAD_ANIMAL_REMOVAL", "priority": "High"},
            {"name": "Plastic waste", "code": "PLASTIC_WASTE", "priority": "Low"},
            {"name": "Illegal dumping", "code": "ILLEGAL_DUMPING", "priority": "Medium"},
            {"name": "Open dumping", "code": "OPEN_DUMPING", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "SANITATION_CLEANLINESS",
        "name": "Sanitation & Cleanliness",
        "category_alias": "Sanitation",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Street not cleaned", "code": "STREET_NOT_CLEANED", "priority": "Low"},
            {"name": "Public toilet not cleaned", "code": "PUBLIC_TOILET_NOT_CLEANED", "priority": "Medium"},
            {"name": "Public toilet damaged", "code": "PUBLIC_TOILET_DAMAGED", "priority": "Medium"},
            {"name": "Public toilet unavailable", "code": "PUBLIC_TOILET_UNAVAILABLE", "priority": "Medium"},
            {"name": "Sweeping problem", "code": "SWEEPING_PROBLEM", "priority": "Low"},
            {"name": "Drain cleaning required", "code": "DRAIN_CLEANING_REQUIRED", "priority": "Medium"},
            {"name": "Manhole cleaning required", "code": "MANHOLE_CLEANING_REQUIRED", "priority": "High"},
            {"name": "Mosquito breeding", "code": "MOSQUITO_BREEDING", "priority": "High"},
            {"name": "Foul smell", "code": "FOUL_SMELL", "priority": "Medium"},
            {"name": "Unsanitary public area", "code": "UNSANITARY_PUBLIC_AREA", "priority": "Medium"},
            {"name": "Open defecation", "code": "OPEN_DEFECATION", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "PUBLIC_HEALTH",
        "name": "Public Health",
        "category_alias": "Hospital / Health Emergency",
        "operational_dept": "Health Dept",
        "duty": "Hospital",
        "complaint_types": [
            {"name": "Government hospital service issue", "code": "GOVT_HOSPITAL_SERVICE_ISSUE", "priority": "High"},
            {"name": "PHC service issue", "code": "PHC_SERVICE_ISSUE", "priority": "Medium"},
            {"name": "Hospital cleanliness", "code": "HOSPITAL_CLEANLINESS", "priority": "High"},
            {"name": "Doctor unavailable", "code": "DOCTOR_UNAVAILABLE", "priority": "Critical"},
            {"name": "Staff unavailable", "code": "STAFF_UNAVAILABLE", "priority": "High"},
            {"name": "Long waiting time", "code": "LONG_WAITING_TIME", "priority": "Low"},
            {"name": "Medicine unavailable", "code": "MEDICINE_UNAVAILABLE", "priority": "High"},
            {"name": "Medical equipment unavailable", "code": "MEDICAL_EQUIPMENT_UNAVAILABLE", "priority": "High"},
            {"name": "Ambulance unavailable", "code": "AMBULANCE_UNAVAILABLE", "priority": "Critical"},
            {"name": "Ambulance delay", "code": "AMBULANCE_DELAY", "priority": "Critical"},
            {"name": "Emergency service issue", "code": "EMERGENCY_SERVICE_ISSUE", "priority": "Critical"},
            {"name": "Laboratory service issue", "code": "LABORATORY_SERVICE_ISSUE", "priority": "Medium"},
            {"name": "Vaccination service issue", "code": "VACCINATION_SERVICE_ISSUE", "priority": "Medium"},
            {"name": "Health centre infrastructure", "code": "HEALTH_CENTRE_INFRASTRUCTURE", "priority": "Medium"},
            {"name": "Disease outbreak", "code": "DISEASE_OUTBREAK", "priority": "Critical"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "POLICE_PUBLIC_SAFETY",
        "name": "Police & Public Safety",
        "category_alias": "Women Safety Issue",
        "operational_dept": "Police Dept",
        "duty": "Women Safety",
        "complaint_types": [
            {"name": "Eve teasing / harassment", "code": "HARASSMENT", "priority": "Critical"},
            {"name": "Unsafe area for women", "code": "UNSAFE_AREA", "priority": "High"},
            {"name": "Police patrolling required", "code": "PATROLLING_REQUIRED", "priority": "Medium"},
            {"name": "Law and order problem", "code": "LAW_AND_ORDER", "priority": "High"},
            {"name": "Theft / Burglary report", "code": "THEFT_REPORT", "priority": "High"},
            {"name": "Public nuisance", "code": "PUBLIC_NUISANCE", "priority": "Medium"},
            {"name": "Illegal gambling / substances", "code": "ILLEGAL_ACTIVITIES", "priority": "High"},
            {"name": "FIR registration delay", "code": "FIR_DELAY", "priority": "Medium"},
            {"name": "Police misbehavior", "code": "POLICE_MISBEHAVIOR", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "TRAFFIC_TRANSPORTATION",
        "name": "Traffic & Transportation",
        "category_alias": "Public Transport Issue",
        "operational_dept": "Public Works",
        "duty": "Road",
        "complaint_types": [
            {"name": "Traffic signal not working", "code": "TRAFFIC_SIGNAL_NOT_WORKING", "priority": "High"},
            {"name": "Severe traffic congestion", "code": "SEVERE_TRAFFIC_CONGESTION", "priority": "Medium"},
            {"name": "Public bus irregular / canceled", "code": "BUS_IRREGULAR", "priority": "Low"},
            {"name": "Bus stop damaged / shelter missing", "code": "BUS_STOP_DAMAGED", "priority": "Low"},
            {"name": "Illegal vehicle parking", "code": "ILLEGAL_PARKING", "priority": "Medium"},
            {"name": "Overcharging by auto / taxi", "code": "FARE_OVERCHARGING", "priority": "Low"},
            {"name": "Reckless driving / Overspeeding", "code": "RECKLESS_DRIVING", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "EDUCATION",
        "name": "Education",
        "category_alias": "Education",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Govt school infrastructure damaged", "code": "SCHOOL_INFRA_DAMAGED", "priority": "Medium"},
            {"name": "Teacher absent / shortage", "code": "TEACHER_SHORTAGE", "priority": "Medium"},
            {"name": "Mid-day meal quality issue", "code": "MIDDAY_MEAL_ISSUE", "priority": "High"},
            {"name": "Drinking water in school", "code": "SCHOOL_WATER_ISSUE", "priority": "High"},
            {"name": "Toilets in school broken / dirty", "code": "SCHOOL_TOILET_ISSUE", "priority": "High"},
            {"name": "Textbook / uniform distribution delay", "code": "BOOK_DISTRIBUTION_DELAY", "priority": "Low"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "MUNICIPAL_SERVICES",
        "name": "Municipal / Corporation Services",
        "category_alias": "Municipal Services",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Birth / Death certificate delay", "code": "CERTIFICATE_DELAY", "priority": "Low"},
            {"name": "Trade license issue", "code": "TRADE_LICENSE_ISSUE", "priority": "Low"},
            {"name": "Property tax assessment error", "code": "PROPERTY_TAX_ERROR", "priority": "Low"},
            {"name": "Illegal construction in neighborhood", "code": "ILLEGAL_CONSTRUCTION", "priority": "Medium"},
            {"name": "Encroachment of public space", "code": "ENCROACHMENT", "priority": "Medium"},
            {"name": "Hoarding / Advertisement hazard", "code": "HOARDING_HAZARD", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "ENVIRONMENT_POLLUTION",
        "name": "Environment & Pollution",
        "category_alias": "Noise Pollution",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Loud music / loudspeaker noise", "code": "NOISE_POLLUTION", "priority": "Medium"},
            {"name": "Industrial smoke / air pollution", "code": "AIR_POLLUTION", "priority": "High"},
            {"name": "Chemical / toxic water dumping", "code": "CHEMICAL_DUMPING", "priority": "Critical"},
            {"name": "Open burning of garbage", "code": "GARBAGE_BURNING", "priority": "Medium"},
            {"name": "Illegal tree cutting", "code": "ILLEGAL_TREE_CUTTING", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "DISASTER_MANAGEMENT",
        "name": "Disaster Management",
        "category_alias": "Emergency",
        "operational_dept": "Public Works",
        "duty": "Road",
        "complaint_types": [
            {"name": "Severe cyclone / storm damage", "code": "CYCLONE_DAMAGE", "priority": "Critical"},
            {"name": "Flash flood / River overflow", "code": "FLOOD_EMERGENCY", "priority": "Critical"},
            {"name": "Landslide on road / hill", "code": "LANDSLIDE", "priority": "Critical"},
            {"name": "Building collapse risk / structural damage", "code": "BUILDING_COLLAPSE", "priority": "Critical"},
            {"name": "Relief camp / food shortage in disaster", "code": "RELIEF_SHORTAGE", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "AGRICULTURE",
        "name": "Agriculture",
        "category_alias": "Agriculture",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Canal water not reaching tail-end", "code": "CANAL_WATER_ISSUE", "priority": "High"},
            {"name": "Seed / fertilizer availability issue", "code": "FERTILIZER_AVAILABILITY", "priority": "Medium"},
            {"name": "Crop insurance claim delay (PMFBY)", "code": "CROP_INSURANCE_DELAY", "priority": "Low"},
            {"name": "Agricultural power supply erratic", "code": "AGRI_POWER_ERRATIC", "priority": "High"},
            {"name": "Spurious / fake pesticides sold", "code": "SPURIOUS_PESTICIDES", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "LAND_REVENUE",
        "name": "Land & Revenue",
        "category_alias": "Land Revenue",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Pattadar passbook / mutation delay", "code": "MUTATION_DELAY", "priority": "Low"},
            {"name": "Land survey / boundary dispute issue", "code": "LAND_SURVEY_ISSUE", "priority": "Low"},
            {"name": "Village revenue officer unavailable", "code": "VRO_UNAVAILABLE", "priority": "Low"},
            {"name": "Govt land encroachment", "code": "GOVT_LAND_ENCROACHMENT", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "FOOD_RATION_PDS",
        "name": "Food / Ration / PDS",
        "category_alias": "Public Store / Ration",
        "operational_dept": "Ration Dept",
        "duty": "Ration",
        "complaint_types": [
            {"name": "Ration shop closed during working hours", "code": "RATION_SHOP_CLOSED", "priority": "Medium"},
            {"name": "Ration card biometric failure / device issue", "code": "BIOMETRIC_FAILURE", "priority": "Medium"},
            {"name": "Short measure / underweighing of grain", "code": "SHORT_MEASURE", "priority": "Medium"},
            {"name": "Poor quality rice / wheat / grain", "code": "POOR_GRAIN_QUALITY", "priority": "Medium"},
            {"name": "Dealer demanded illegal money", "code": "DEALER_BRIBE_DEMAND", "priority": "High"},
            {"name": "New ration card application delay", "code": "NEW_RATION_CARD_DELAY", "priority": "Low"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "EMPLOYMENT_LABOUR",
        "name": "Employment & Labour",
        "category_alias": "Labour",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "MGNREGA wage payment delay", "code": "MGNREGA_WAGE_DELAY", "priority": "Medium"},
            {"name": "MGNREGA job card not issued", "code": "MGNREGA_CARD_ISSUE", "priority": "Low"},
            {"name": "Unorganized worker safety violation", "code": "LABOUR_SAFETY_VIOLATION", "priority": "High"},
            {"name": "Minimum wages not paid", "code": "MINIMUM_WAGE_VIOLATION", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "PENSION_SENIOR_CITIZEN",
        "name": "Pension & Senior Citizen Services",
        "category_alias": "Pension / Welfare",
        "operational_dept": "Public Works",
        "duty": "Pension",
        "complaint_types": [
            {"name": "Old age pension disbursement delay", "code": "OLD_AGE_PENSION_DELAY", "priority": "Medium"},
            {"name": "Widow pension issue", "code": "WIDOW_PENSION_ISSUE", "priority": "Medium"},
            {"name": "Disability pension issue", "code": "DISABILITY_PENSION_ISSUE", "priority": "Medium"},
            {"name": "Pension stopped without notice", "code": "PENSION_STOPPED", "priority": "High"},
            {"name": "Senior citizen harassment / neglect", "code": "SENIOR_CITIZEN_HARASSMENT", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "SOCIAL_WELFARE",
        "name": "Social Welfare",
        "category_alias": "Social Welfare",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "SC/ST/OBC scholarship delay", "code": "SCHOLARSHIP_DELAY", "priority": "Low"},
            {"name": "Govt welfare hostel condition poor", "code": "HOSTEL_CONDITION_POOR", "priority": "Medium"},
            {"name": "Welfare scheme subsidy pending", "code": "SUBSIDY_PENDING", "priority": "Low"},
            {"name": "Discrimination in public facility", "code": "DISCRIMINATION_REPORT", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "HOUSING_URBAN_DEV",
        "name": "Housing & Urban Development",
        "category_alias": "Housing",
        "operational_dept": "Public Works",
        "duty": "Road",
        "complaint_types": [
            {"name": "Govt housing scheme (PMAY) installment delay", "code": "PMAY_INSTALLMENT_DELAY", "priority": "Low"},
            {"name": "Allotment grievance", "code": "HOUSING_ALLOTMENT_GRIEVANCE", "priority": "Low"},
            {"name": "Slum rehabilitation infrastructure issue", "code": "SLUM_REHAB_ISSUE", "priority": "Medium"},
            {"name": "Defective construction in govt flats", "code": "DEFECTIVE_CONSTRUCTION", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "BANKING_FINANCIAL",
        "name": "Banking & Financial Services",
        "category_alias": "Banking",
        "operational_dept": "Public Works",
        "duty": "Other",
        "complaint_types": [
            {"name": "Bank branch refusal to open Jan Dhan account", "code": "JAN_DHAN_REFUSAL", "priority": "Low"},
            {"name": "ATM cash unavailable in rural area", "code": "ATM_CASH_OUT", "priority": "Low"},
            {"name": "Direct Benefit Transfer (DBT) credit missing", "code": "DBT_MISSING", "priority": "Medium"},
            {"name": "Unauthorized banking transaction / cyber fraud", "code": "CYBER_FINANCIAL_FRAUD", "priority": "Critical"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "CONSUMER_COMPLAINTS",
        "name": "Consumer Complaints",
        "category_alias": "Consumer",
        "operational_dept": "Public Works",
        "duty": "Other",
        "complaint_types": [
            {"name": "MRP violation / overcharging", "code": "MRP_VIOLATION", "priority": "Low"},
            {"name": "Defective product replacement refusal", "code": "DEFECTIVE_PRODUCT", "priority": "Low"},
            {"name": "Misleading advertisement", "code": "MISLEADING_AD", "priority": "Low"},
            {"name": "Expired medicine or food sold", "code": "EXPIRED_GOODS_SOLD", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "TELECOM_INTERNET",
        "name": "Telecom & Internet",
        "category_alias": "Telecom",
        "operational_dept": "Electricity",
        "duty": "Electricity",
        "complaint_types": [
            {"name": "Broadband optical fiber cable hanging / cut", "code": "FIBER_CABLE_HANGING", "priority": "Medium"},
            {"name": "No mobile network connectivity in village", "code": "NO_MOBILE_NETWORK", "priority": "Low"},
            {"name": "Tower installation hazard in residential area", "code": "TOWER_HAZARD", "priority": "Medium"},
            {"name": "Cyber harassment via telecommunication", "code": "CYBER_HARASSMENT", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "POSTAL_SERVICES",
        "name": "Postal Services",
        "category_alias": "Postal",
        "operational_dept": "Public Works",
        "duty": "Other",
        "complaint_types": [
            {"name": "Speed post / registered letter lost or delayed", "code": "POST_DELAY", "priority": "Low"},
            {"name": "Post office savings account transaction issue", "code": "POST_SAVINGS_ISSUE", "priority": "Low"},
            {"name": "Postman irregular delivery in rural ward", "code": "POSTMAN_IRREGULAR", "priority": "Low"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "RAILWAY_SERVICES",
        "name": "Railway Services",
        "category_alias": "Railway",
        "operational_dept": "Public Works",
        "duty": "Road",
        "complaint_types": [
            {"name": "Railway station cleanliness & toilet issue", "code": "RAILWAY_STATION_DIRT", "priority": "Medium"},
            {"name": "Railway level crossing gate damaged / stuck", "code": "LEVEL_CROSSING_DAMAGED", "priority": "Critical"},
            {"name": "Passenger amenity / fan / water missing", "code": "RAILWAY_AMENITY_MISSING", "priority": "Low"},
            {"name": "Railway track damage or obstruction noticed", "code": "TRACK_OBSTRUCTION", "priority": "Critical"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "AIRPORT_AVIATION",
        "name": "Airport & Aviation",
        "category_alias": "Aviation",
        "operational_dept": "Public Works",
        "duty": "Other",
        "complaint_types": [
            {"name": "Airport passenger access / wheelchair issue", "code": "AIRPORT_ACCESSIBILITY", "priority": "Low"},
            {"name": "Airport taxi overcharging / harassment", "code": "AIRPORT_TAXI_ISSUE", "priority": "Low"},
            {"name": "Flight delay baggage mishandling", "code": "BAGGAGE_MISHANDLING", "priority": "Low"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "GOVT_OFFICE_SERVICES",
        "name": "Government Office / Citizen Services",
        "category_alias": "Citizen Services",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Govt office closed during working hours", "code": "OFFICE_CLOSED", "priority": "Medium"},
            {"name": "Officer unavailable / repeated postponement", "code": "OFFICER_ABSENT", "priority": "Medium"},
            {"name": "Bribe demanded for service", "code": "BRIBE_DEMAND", "priority": "Critical"},
            {"name": "Citizen charter service timeline breached", "code": "CITIZEN_CHARTER_BREACH", "priority": "Low"},
            {"name": "RTI application response delayed", "code": "RTI_DELAY", "priority": "Low"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "DIGITAL_GOVT_SERVICES",
        "name": "Digital Government Services",
        "category_alias": "Digital Services",
        "operational_dept": "Public Works",
        "duty": "Other",
        "complaint_types": [
            {"name": "Seva kendra / MeeSeva portal downtime", "code": "PORTAL_DOWNTIME", "priority": "Low"},
            {"name": "Payment debited but receipt not generated", "code": "PAYMENT_DEBITED_NO_RECEIPT", "priority": "Medium"},
            {"name": "Kiosk operator charging above govt rate", "code": "KIOSK_OVERCHARGING", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "IDENTITY_DOCUMENTS",
        "name": "Identity & Civil Documents",
        "category_alias": "Identity Documents",
        "operational_dept": "Public Works",
        "duty": "Other",
        "complaint_types": [
            {"name": "Aadhaar enrolment / update center issue", "code": "AADHAAR_CENTER_ISSUE", "priority": "Low"},
            {"name": "Voter ID card correction delay", "code": "VOTER_ID_DELAY", "priority": "Low"},
            {"name": "Income / Caste certificate verification delay", "code": "CASTE_INCOME_CERT_DELAY", "priority": "Low"},
            {"name": "Passport verification issue", "code": "PASSPORT_VERIFY_ISSUE", "priority": "Low"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "PARKS_PUBLIC_PLACES",
        "name": "Parks & Public Places",
        "category_alias": "Parks",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Public park benches / playground broken", "code": "PLAYGROUND_BROKEN", "priority": "Low"},
            {"name": "Park lighting not functioning", "code": "PARK_LIGHTING_OFF", "priority": "Low"},
            {"name": "Public walking track damaged", "code": "WALKING_TRACK_DAMAGED", "priority": "Low"},
            {"name": "Antisocial elements gathered in public park", "code": "ANTISOCIAL_PARK", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "ANIMAL_STRAY_ISSUES",
        "name": "Animal & Stray Animal Issues",
        "category_alias": "Stray Animals",
        "operational_dept": "Public Works",
        "duty": "Panchayat",
        "complaint_types": [
            {"name": "Stray dog bite menace / aggressive pack", "code": "STRAY_DOG_MENACE", "priority": "Critical"},
            {"name": "Injured / sick stray animal needing rescue", "code": "ANIMAL_RESCUE", "priority": "High"},
            {"name": "Dead animal on public road", "code": "DEAD_ANIMAL_ROAD", "priority": "High"},
            {"name": "Stray cattle blocking main traffic road", "code": "STRAY_CATTLE_BLOCKING", "priority": "Medium"},
            {"name": "Monkey menace in residential locality", "code": "MONKEY_MENACE", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "FORESTRY_WILDLIFE",
        "name": "Forestry & Wildlife",
        "category_alias": "Forestry",
        "operational_dept": "Public Works",
        "duty": "Other",
        "complaint_types": [
            {"name": "Wild animal (leopard/elephant/snake) entered village", "code": "WILD_ANIMAL_INCURSION", "priority": "Critical"},
            {"name": "Forest fire spotted", "code": "FOREST_FIRE", "priority": "Critical"},
            {"name": "Poaching or illegal timber transit", "code": "POACHING_TIMBER", "priority": "High"},
            {"name": "Fallen tree blocking highway or road", "code": "FALLEN_TREE_ROAD", "priority": "High"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "CONSTRUCTION_PUBLIC_WORKS",
        "name": "Construction & Public Works",
        "category_alias": "Public Works",
        "operational_dept": "Public Works",
        "duty": "Road",
        "complaint_types": [
            {"name": "Substandard material used in public building", "code": "SUBSTANDARD_MATERIAL", "priority": "High"},
            {"name": "Contractor abandoned road/drain work halfway", "code": "ABANDONED_WORK", "priority": "Medium"},
            {"name": "No safety barricades around deep excavation", "code": "UNSAFE_EXCAVATION", "priority": "Critical"},
            {"name": "Govt community hall / building damaged", "code": "COMMUNITY_HALL_DAMAGED", "priority": "Low"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "FIRE_EMERGENCY",
        "name": "Fire & Emergency Services",
        "category_alias": "Fire Emergency",
        "operational_dept": "Public Works",
        "duty": "Road",
        "complaint_types": [
            {"name": "Active fire incident / smoke rising", "code": "ACTIVE_FIRE", "priority": "Critical"},
            {"name": "LPG cylinder leakage hazard in colony", "code": "LPG_LEAKAGE", "priority": "Critical"},
            {"name": "Fire hydrant dry / damaged", "code": "FIRE_HYDRANT_DAMAGED", "priority": "High"},
            {"name": "Building fire safety norms violation", "code": "FIRE_SAFETY_VIOLATION", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Critical"}
        ]
    },
    {
        "code": "LEGAL_ADMINISTRATIVE",
        "name": "Legal / Administrative Services",
        "category_alias": "Legal Services",
        "operational_dept": "Public Works",
        "duty": "Other",
        "complaint_types": [
            {"name": "Lok Adalat / Legal aid inquiry issue", "code": "LEGAL_AID_ISSUE", "priority": "Low"},
            {"name": "Notary / Sub-registrar office delay", "code": "REGISTRATION_DELAY", "priority": "Low"},
            {"name": "Court complex citizen facility broken", "code": "COURT_FACILITY_BROKEN", "priority": "Low"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    },
    {
        "code": "OTHER_DEPARTMENT",
        "name": "Other Department",
        "category_alias": "Other",
        "operational_dept": "Public Works",
        "duty": "Other",
        "complaint_types": [
            {"name": "Other civic problem", "code": "OTHER_CIVIC_PROBLEM", "priority": "Medium"},
            {"name": "Other", "code": "OTHER", "priority": "Medium"}
        ]
    }
]


async def ensure_seed_data(db):
    """
    Idempotently seeds authoritative departments and India locations into MongoDB.
    Does NOT wipe or reset any existing collections.
    """
    try:
        # 1. Seed Departments
        dept_coll = db["departments"]
        for dept in DEPARTMENTS_CATALOG:
            await dept_coll.update_one(
                {"code": dept["code"]},
                {
                    "$set": {
                        "code": dept["code"],
                        "name": dept["name"],
                        "category_alias": dept.get("category_alias"),
                        "operational_dept": dept.get("operational_dept", "Public Works"),
                        "duty": dept.get("duty", "Other"),
                        "complaint_types": dept.get("complaint_types", []),
                        "active": True,
                        "updated_at": datetime.utcnow()
                    },
                    "$setOnInsert": {
                        "created_at": datetime.utcnow()
                    }
                },
                upsert=True
            )
        logger.info(f"Departments catalog verified ({len(DEPARTMENTS_CATALOG)} departments).")

        # 2. Seed Locations
        loc_coll = db["locations"]
        for state_name, districts in INDIA_LOCATIONS.items():
            await loc_coll.update_one(
                {"country": "India", "state": state_name},
                {
                    "$set": {
                        "country": "India",
                        "state": state_name,
                        "districts": districts,
                        "updated_at": datetime.utcnow()
                    },
                    "$setOnInsert": {
                        "created_at": datetime.utcnow()
                    }
                },
                upsert=True
            )
        logger.info(f"India locations verified ({len(INDIA_LOCATIONS)} States/UTs).")

    except Exception as exc:
        logger.warning(f"Error during idempotent seed verification: {exc}")

