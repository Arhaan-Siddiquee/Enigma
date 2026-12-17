import { Label } from "../ui/label";
import { Input } from "../ui/input";

const dimensionsOptions = [
  { label: "W", property: "width" },
  { label: "H", property: "height" },
];

type Props = {
  width: string;
  height: string;
  isEditingRef: React.MutableRefObject<boolean>;
  handleInputChange: (property: string, value: string) => void;
};

const Dimensions = ({
  width,
  height,
  isEditingRef,
  handleInputChange,
}: Props) => (
  <section className='editor-group editor-dimensions'>
    <h3>Dimensions</h3>
    <div className='flex gap-2'>
      {dimensionsOptions.map((item) => (
        <div key={item.label} className='editor-field'>
          <Label htmlFor={item.property}>{item.label}</Label>
          <Input
            type='number'
            id={item.property}
            placeholder='100'
            value={item.property === "width" ? width : height}
            aria-label={item.property}
            min={10}
            onChange={(e) => handleInputChange(item.property, e.target.value)}
            onBlur={(e) => {
              isEditingRef.current = false;
            }}
          />
        </div>
      ))}
    </div>
  </section>
);

export default Dimensions;
