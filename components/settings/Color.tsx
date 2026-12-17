import { Label } from "../ui/label";

type Props = {
  inputRef: any;
  attribute: string;
  placeholder: string;
  attributeType: string;
  handleInputChange: (property: string, value: string) => void;
};

const Color = ({
  inputRef,
  attribute,
  placeholder,
  attributeType,
  handleInputChange,
}: Props) => (
  <div className='editor-group'>
    <h3>{placeholder}</h3>
    <div
      className='editor-field editor-color'
      onClick={() => inputRef.current.click()}
    >
      <input
        type='color'
        aria-label={attributeType}
        value={attribute}
        ref={inputRef}
        onChange={(e) => handleInputChange(attributeType, e.target.value)}
      />
      <Label>{attribute || "None"}</Label>
      <Label>90%</Label>
    </div>
  </div>
);

export default Color;
