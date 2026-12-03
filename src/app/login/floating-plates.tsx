import { FoodIcon } from "@/components/food-icon";

// Two floating plates with a slight tilt (design: Login/Signup header).
export function FloatingPlates() {
	return (
		<div aria-hidden="true" className="absolute inset-0">
			<div className="absolute -left-4 top-8 float">
				<FoodIcon name="nasi lemak" cuisine="malay" size={30} />
			</div>
			<div className="absolute -right-4 top-4 float" style={{ animationDelay: "1.2s" }}>
				<FoodIcon name="roti canai" cuisine="indian" size={26} />
			</div>
			<div className="absolute left-1/2 -bottom-6 -translate-x-1/2 float" style={{ animationDelay: "0.6s" }}>
				<FoodIcon name="satay" cuisine="malay" size={22} />
			</div>
		</div>
	);
}
