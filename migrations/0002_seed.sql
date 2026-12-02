-- Seed: 5 sample places in Seri Kembangan, Selangor
-- Distances are all within ~3 km of the centre point (3.03333, 101.71667).

INSERT INTO places (name, lat, lng, address, cuisine, price_level, opening_hours, halal_status, status, verified_at) VALUES
	('Nasi Kandar Pelita Seri Kembangan', 3.03240, 101.71880, 'Jalan Besar, Seri Kembangan', 'Indian', 2, 'Open 24 hours', 'muslim_owned', 'live', datetime('now')),
	('Restoran Fazal Nasi Kandar', 3.03520, 101.71250, 'Taman Muhibbah, Seri Kembangan', 'Indian', 2, 'Open till 12 AM', 'muslim_owned', 'live', datetime('now')),
	('McDonald''s Seri Kembangan', 3.03030, 101.71690, 'Jalan Besar, Seri Kembangan', 'Fast food', 2, 'Open 24 hours', 'jakim', 'live', datetime('now')),
	('KFC Seri Kembangan', 3.03390, 101.71950, 'Taman Seri Kembangan', 'Fast food', 2, 'Open 10 AM to 10 PM', 'jakim', 'live', datetime('now')),
	('Papa Rich Equine', 3.02600, 101.70500, 'Jalan Equine 9D, Taman Equine, Seri Kembangan', 'Western', 2, 'Open 10 AM to 10 PM', 'pork_free', 'live', NULL);
