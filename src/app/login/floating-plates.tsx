import { Plate } from "@/components/plate";

// Two floating plates with a slight tilt (design: Login/Signup header).
export function FloatingPlates() {
	return (
		<div aria-hidden="true" className="absolute inset-0">
			<div className="absolute -left-4 top-8 float">
				<Plate name="nasi lemak" cuisine="malay" size={84} />
			</div>
			<div className="absolute -right-4 top-4 float" style={{ animationDelay: "1.2s" }}>
				<Plate name="roti canai" cuisine="indian" size={72} />
			</div>
			<div className="absolute left-1/2 -bottom-6 -translate-x-1/2 float" style={{ animationDelay: "0.6s" }}>
				<Plate name="satay" cuisine="satay" size={64} />
			</div>
		</div>
	);
}
