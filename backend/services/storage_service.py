from __future__ import annotations


class StorageService:
    STORAGE_DIRECTORY = {
        "chennai": [
            {"name": "Koyambedu Agri Cold Storage", "owner": "R. Kumar", "phone": "+91-98400-11223", "distanceKm": 8},
            {"name": "Tambaram Warehouse Hub", "owner": "S. Priya", "phone": "+91-96000-33445", "distanceKm": 18},
        ],
        "coimbatore": [
            {"name": "Mettupalayam Crop Store", "owner": "V. Mani", "phone": "+91-98650-44556", "distanceKm": 12},
            {"name": "Pollachi Fresh Hold", "owner": "A. Radhika", "phone": "+91-97870-77889", "distanceKm": 24},
        ],
    }

    def lookup_nearby_storage(self, location: str) -> list[dict]:
        key = (location or "").strip().lower()
        for city, facilities in self.STORAGE_DIRECTORY.items():
            if city in key:
                return facilities
        return [
            {"name": "Regional Agri Warehouse", "owner": "Local Market Board", "phone": "+91-90000-00000", "distanceKm": 15},
            {"name": "Community Cold Storage", "owner": "District Cooperative", "phone": "+91-91111-11111", "distanceKm": 27},
        ]
