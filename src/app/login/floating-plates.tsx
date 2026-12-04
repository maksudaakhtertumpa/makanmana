import { FoodIcon } from "@/components/food-icon";

// Floating plates in the login/signup card header (design: Login.dc.html).
// All plates stay fully inside the card.
export function FloatingPlates() {
	return (
		<div aria-hidden="true" className="absolute inset-0">
			<div className="absolute left-6 top-7 float">
				<FoodIcon name="nasi lemak" cuisine="malay" size={32} />
			</div>
			<div className="absolute right-7 top-5 float" style={{ animationDelay: "1s" }}>
				<FoodIcon name="mee goreng" cuisine="malay" size={29} />
			</div>
			<div className="absolute left-11 top-24 float" style={{ animationDelay: "2s" }}>
				<FoodIcon name="satay" cuisine="malay" size={22} />
			</div>
			<div className="absolute right-10 top-[88px] float" style={{ animationDelay: "1.5s" }}>
				<FoodIcon name="roti canai" cuisine="indian" size={24} />
			</div>
		</div>
	);
}
